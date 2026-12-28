import { CERTIFICATES, NOTICE_ASSET, PASS_PAIRS } from '../data/munArchive.ts';

export const INITIAL_LOAD_BUDGET_MS = 2000;
export const MINIMUM_NOTICE_MS = 320;
export const DEFAULT_PRELOAD_CONCURRENCY = 6;

export interface PreloadTargets {
  publicUrls: string[];
  protectedPaths: string[];
}

export interface PreloadProgress {
  loaded: number;
  total: number;
  completedWithinBudget: boolean;
}

export class UnauthorizedPreviewError extends Error {
  constructor(message = 'Unauthorized preview session') {
    super(message);
    this.name = 'UnauthorizedPreviewError';
  }
}

const objectUrlCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

export function getCachedImageUrl(apiPath: string): string | null {
  return objectUrlCache.get(apiPath) ?? null;
}

export function setCachedImageUrl(apiPath: string, objectUrl: string): void {
  objectUrlCache.set(apiPath, objectUrl);
}

export function clearImageCache(): void {
  inFlightCache.clear();
  for (const url of objectUrlCache.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore in non-browser environments
    }
  }
  objectUrlCache.clear();
}

/**
 * Collects all public and session-protected images that belong on the archive page.
 */
export function collectPreloadTargets(): PreloadTargets {
  const publicUrls = ['/assets/previews/srcs-logo.png', NOTICE_ASSET.previewSrc];
  const seen = new Set<string>();
  const protectedPaths: string[] = [];

  for (const pass of PASS_PAIRS) {
    for (const path of [pass.frontApiPath, pass.backApiPath]) {
      if (!seen.has(path)) {
        seen.add(path);
        protectedPaths.push(path);
      }
    }
  }

  for (const cert of CERTIFICATES) {
    if (!seen.has(cert.apiPath)) {
      seen.add(cert.apiPath);
      protectedPaths.push(cert.apiPath);
    }
  }

  return { publicUrls, protectedPaths };
}

/**
 * Fetches and caches an in-memory Object URL for a protected preview image,
 * deduplicating concurrent requests for the same path.
 */
export async function loadProtectedImageUrl(
  apiPath: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<string> {
  const cached = objectUrlCache.get(apiPath);
  if (cached) {
    return cached;
  }

  const existing = inFlightCache.get(apiPath);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const response = await fetch(apiPath, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: 'no-store',
      signal,
    });

    if (response.status === 401) {
      throw new UnauthorizedPreviewError();
    }
    if (!response.ok) {
      throw new Error(`Document request failed (${response.status})`);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    objectUrlCache.set(apiPath, objectUrl);
    return objectUrl;
  })();

  inFlightCache.set(apiPath, promise);
  try {
    return await promise;
  } finally {
    inFlightCache.delete(apiPath);
  }
}

export function preloadPublicImageUrl(url: string): Promise<void> {
  if (typeof Image === 'undefined') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = url;
  });
}

export async function runWithConcurrency<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  if (items.length === 0) {
    return;
  }
  const limit = Math.max(1, Math.min(concurrency, items.length));
  let cursor = 0;

  const workers = Array.from({ length: limit }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      await worker(items[idx]);
    }
  });

  await Promise.all(workers);
}

export interface BudgetedPreloadOptions {
  publicUrls: string[];
  protectedPaths: string[];
  sessionToken: string | null;
  budgetMs?: number;
  concurrency?: number;
  preloadPublic?: (url: string) => Promise<void>;
  fetchProtected?: (path: string, token: string) => Promise<unknown>;
  onProgress?: (progress: PreloadProgress) => void;
}

/**
 * Runs background image preloading inside a strict time ceiling (default 2000ms)
 * so the initial loading notice always resolves promptly without blocking the user.
 */
export async function preloadImagesWithBudget({
  publicUrls,
  protectedPaths,
  sessionToken,
  budgetMs = INITIAL_LOAD_BUDGET_MS,
  concurrency = DEFAULT_PRELOAD_CONCURRENCY,
  preloadPublic = preloadPublicImageUrl,
  fetchProtected = (path, token) => loadProtectedImageUrl(path, token),
  onProgress,
}: BudgetedPreloadOptions): Promise<PreloadProgress> {
  const total = publicUrls.length + protectedPaths.length;
  let loaded = 0;

  const bump = () => {
    loaded += 1;
    onProgress?.({
      loaded,
      total,
      completedWithinBudget: loaded >= total,
    });
  };

  const publicTask = runWithConcurrency(publicUrls, concurrency, async (url) => {
    try {
      await preloadPublic(url);
    } finally {
      bump();
    }
  });

  const protectedTask = sessionToken
    ? runWithConcurrency(protectedPaths, concurrency, async (path) => {
        try {
          await fetchProtected(path, sessionToken);
        } catch {
          // Individual component mount will retry cleanly if a preflight request missed
        } finally {
          bump();
        }
      })
    : Promise.resolve();

  const allDone = Promise.all([publicTask, protectedTask]).then(() => true);

  const timer = new Promise<boolean>((resolve) => {
    const id = setTimeout(() => resolve(false), Math.max(0, budgetMs));
    void allDone.finally(() => clearTimeout(id));
  });

  const completedWithinBudget = await Promise.race([allDone, timer]);

  return {
    loaded,
    total,
    completedWithinBudget,
  };
}
