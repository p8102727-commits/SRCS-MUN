import { CERTIFICATES, NOTICE_ASSET, PASS_PAIRS } from '../data/munArchive.ts';

export const INITIAL_LOAD_BUDGET_MS = 2000;
export const MINIMUM_NOTICE_MS = 320;
export const DEFAULT_PRELOAD_CONCURRENCY = 4;

export type LoadStage = 'notice' | 'passes' | 'certificates' | 'complete';

export interface PreloadTargets {
  noticeUrls: string[];
  passPaths: string[];
  certificatePaths: string[];
  publicUrls: string[];
  protectedPaths: string[];
}

export interface SequentialPreloadProgress {
  stage: LoadStage;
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
const cacheListeners = new Map<string, Set<(objectUrl: string) => void>>();

function notifyCacheListeners(apiPath: string, objectUrl: string): void {
  const listeners = cacheListeners.get(apiPath);
  if (!listeners) {
    return;
  }
  for (const listener of listeners) {
    listener(objectUrl);
  }
}

export function subscribeCachedImage(
  apiPath: string,
  listener: (objectUrl: string) => void,
): () => void {
  let set = cacheListeners.get(apiPath);
  if (!set) {
    set = new Set();
    cacheListeners.set(apiPath, set);
  }
  set.add(listener);

  return () => {
    const current = cacheListeners.get(apiPath);
    if (!current) {
      return;
    }
    current.delete(listener);
    if (current.size === 0) {
      cacheListeners.delete(apiPath);
    }
  };
}

export function getCachedImageUrl(apiPath: string): string | null {
  return objectUrlCache.get(apiPath) ?? null;
}

export function setCachedImageUrl(apiPath: string, objectUrl: string): void {
  objectUrlCache.set(apiPath, objectUrl);
  notifyCacheListeners(apiPath, objectUrl);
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
 * Collects archive image paths grouped in strict load order:
 * 1. Notice (school crest + official announcement notice)
 * 2. ID Cards / Passes (visible front faces first, then credential backs)
 * 3. Certificates (ordered 1 -> 13)
 */
export function collectPreloadTargets(): PreloadTargets {
  const noticeUrls = ['/assets/previews/srcs-logo.png', NOTICE_ASSET.previewSrc];

  const passSeen = new Set<string>();
  const passPaths: string[] = [];
  // Visible front pass faces first, then credential backs
  for (const path of PASS_PAIRS.map((p) => p.frontApiPath)) {
    if (!passSeen.has(path)) {
      passSeen.add(path);
      passPaths.push(path);
    }
  }
  for (const path of PASS_PAIRS.map((p) => p.backApiPath)) {
    if (!passSeen.has(path)) {
      passSeen.add(path);
      passPaths.push(path);
    }
  }

  const certSeen = new Set<string>();
  const certificatePaths: string[] = [];
  for (const cert of CERTIFICATES) {
    if (!certSeen.has(cert.apiPath)) {
      certSeen.add(cert.apiPath);
      certificatePaths.push(cert.apiPath);
    }
  }

  return {
    noticeUrls,
    passPaths,
    certificatePaths,
    publicUrls: noticeUrls,
    protectedPaths: [...passPaths, ...certificatePaths],
  };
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
    setCachedImageUrl(apiPath, objectUrl);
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

export interface SequentialPreloadOptions {
  noticeUrls: string[];
  passPaths: string[];
  certificatePaths: string[];
  acquireSessionToken: () => Promise<string | null>;
  budgetMs?: number;
  passConcurrency?: number;
  certificateConcurrency?: number;
  preloadPublic?: (url: string) => Promise<void>;
  fetchProtected?: (path: string, token: string) => Promise<unknown>;
  onStageChange?: (stage: LoadStage) => void;
  onProgress?: (progress: SequentialPreloadProgress) => void;
}

/**
 * Strictly loads assets sequentially across stages:
 *   Stage 1: Notice (must finish completely before Stage 2 begins)
 *   Stage 2: ID Cards / Passes (must finish completely before Stage 3 begins)
 *   Stage 3: Certificates 1..13
 *
 * Returns once all stages complete OR once `budgetMs` (default 2000ms) elapses,
 * while remaining background downloads finish cleanly in the exact same order.
 */
export async function preloadImagesSequential({
  noticeUrls,
  passPaths,
  certificatePaths,
  acquireSessionToken,
  budgetMs = INITIAL_LOAD_BUDGET_MS,
  passConcurrency = DEFAULT_PRELOAD_CONCURRENCY,
  certificateConcurrency = DEFAULT_PRELOAD_CONCURRENCY,
  preloadPublic = preloadPublicImageUrl,
  fetchProtected = (path, token) => loadProtectedImageUrl(path, token),
  onStageChange,
  onProgress,
}: SequentialPreloadOptions): Promise<SequentialPreloadProgress> {
  const total = noticeUrls.length + passPaths.length + certificatePaths.length;
  let loaded = 0;
  let currentStage: LoadStage = 'notice';

  const emitProgress = () => {
    onProgress?.({
      stage: currentStage,
      loaded,
      total,
      completedWithinBudget: loaded >= total,
    });
  };

  const setStage = (next: LoadStage) => {
    currentStage = next;
    onStageChange?.(next);
    emitProgress();
  };

  // Start lightweight session token handshake early without fetching protected images yet
  const sessionPromise = acquireSessionToken();

  const pipeline = (async () => {
    // 1. NOTICE STAGE
    setStage('notice');
    await runWithConcurrency(noticeUrls, DEFAULT_PRELOAD_CONCURRENCY, async (url) => {
      try {
        await preloadPublic(url);
      } finally {
        loaded += 1;
        emitProgress();
      }
    });

    const token = await sessionPromise;
    if (!token) {
      setStage('complete');
      return true;
    }

    // 2. ID CARD / PASS STAGE (begins strictly after Notice completes)
    setStage('passes');
    await runWithConcurrency(passPaths, passConcurrency, async (path) => {
      try {
        await fetchProtected(path, token);
      } catch {
        // Fallback mount retry handles transient failures
      } finally {
        loaded += 1;
        emitProgress();
      }
    });

    // 3. CERTIFICATE STAGE (begins strictly after ID Cards complete)
    setStage('certificates');
    await runWithConcurrency(
      certificatePaths,
      certificateConcurrency,
      async (path) => {
        try {
          await fetchProtected(path, token);
        } catch {
          // Fallback mount retry handles transient failures
        } finally {
          loaded += 1;
          emitProgress();
        }
      },
    );

    setStage('complete');
    return true;
  })();

  const timer = new Promise<boolean>((resolve) => {
    const id = setTimeout(() => resolve(false), Math.max(0, budgetMs));
    void pipeline.finally(() => clearTimeout(id));
  });

  const completedWithinBudget = await Promise.race([pipeline, timer]);

  return {
    stage: currentStage,
    loaded,
    total,
    completedWithinBudget,
  };
}
