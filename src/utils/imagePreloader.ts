import { CERTIFICATES, NOTICE_ASSET, PASS_PAIRS } from '../data/munArchive.ts';

export const INITIAL_PRELOAD_MAX_MS = 2000;
export const INITIAL_PRELOAD_MIN_MS = 350;

export interface ArchiveAssetDescriptor {
  key: string;
  url: string;
  requiresAuth: boolean;
}

/**
 * Returns every image resource used across the page, pass fronts/backs,
 * certificate carousel, and pop-ups so they can be preloaded in one pass.
 */
export function getArchiveAssetDescriptors(): ArchiveAssetDescriptor[] {
  const assets: ArchiveAssetDescriptor[] = [
    {
      key: NOTICE_ASSET.previewSrc,
      url: NOTICE_ASSET.previewSrc,
      requiresAuth: false,
    },
    {
      key: '/assets/previews/srcs-logo.png',
      url: '/assets/previews/srcs-logo.png',
      requiresAuth: false,
    },
  ];

  for (const pass of PASS_PAIRS) {
    assets.push({
      key: pass.frontApiPath,
      url: pass.frontApiPath,
      requiresAuth: true,
    });
    assets.push({
      key: pass.backApiPath,
      url: pass.backApiPath,
      requiresAuth: true,
    });
  }

  for (const cert of CERTIFICATES) {
    assets.push({
      key: cert.apiPath,
      url: cert.apiPath,
      requiresAuth: true,
    });
  }

  return assets;
}

export type FetchAssetFn = (
  descriptor: ArchiveAssetDescriptor,
  sessionToken: string | null,
) => Promise<string | null>;

async function defaultFetchAndDecodeAsset(
  descriptor: ArchiveAssetDescriptor,
  sessionToken: string | null,
): Promise<string | null> {
  if (descriptor.requiresAuth && !sessionToken) {
    return null;
  }

  const headers: Record<string, string> = {};
  if (descriptor.requiresAuth && sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  const response = await fetch(descriptor.url, {
    method: 'GET',
    headers,
    cache: descriptor.requiresAuth ? 'no-store' : 'default',
  });

  if (!response.ok) {
    return null;
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  if (typeof Image !== 'undefined') {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.src = objectUrl;
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve()).catch(() => resolve());
      } else {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      }
    });
  }

  return objectUrl;
}

export class ArchiveImageCache {
  private readonly cache = new Map<string, string>();
  private readonly inFlight = new Map<string, Promise<string | null>>();
  private readonly listeners = new Set<() => void>();
  private readonly fetchAsset: FetchAssetFn;

  constructor(fetchAsset: FetchAssetFn = defaultFetchAndDecodeAsset) {
    this.fetchAsset = fetchAsset;
  }

  public get(key: string): string | undefined {
    return this.cache.get(key);
  }

  public size(): number {
    return this.cache.size;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  public loadOne(
    descriptor: ArchiveAssetDescriptor,
    sessionToken: string | null,
  ): Promise<string | null> {
    const existing = this.cache.get(descriptor.key);
    if (existing) {
      return Promise.resolve(existing);
    }

    const pending = this.inFlight.get(descriptor.key);
    if (pending) {
      return pending;
    }

    const promise = this.fetchAsset(descriptor, sessionToken)
      .then((objectUrl) => {
        if (objectUrl) {
          this.cache.set(descriptor.key, objectUrl);
          this.notify();
        }
        return objectUrl;
      })
      .catch(() => null)
      .finally(() => {
        this.inFlight.delete(descriptor.key);
      });

    this.inFlight.set(descriptor.key, promise);
    return promise;
  }

  /**
   * Preloads all archive images in the background with bounded concurrency
   * and guarantees the initial loading notice completes within `maxWaitMs` (2s).
   */
  public async preloadAll(
    sessionToken: string,
    options?: {
      maxWaitMs?: number;
      minWaitMs?: number;
      concurrency?: number;
      onProgress?: (loaded: number, total: number) => void;
    },
  ): Promise<void> {
    const maxWaitMs = options?.maxWaitMs ?? INITIAL_PRELOAD_MAX_MS;
    const minWaitMs = options?.minWaitMs ?? INITIAL_PRELOAD_MIN_MS;
    const concurrency = Math.max(1, options?.concurrency ?? 6);
    const assets = getArchiveAssetDescriptors();
    const total = assets.length;
    let completed = 0;
    let nextIndex = 0;

    options?.onProgress?.(0, total);

    const worker = async () => {
      while (nextIndex < assets.length) {
        const index = nextIndex;
        nextIndex += 1;
        await this.loadOne(assets[index], sessionToken);
        completed += 1;
        options?.onProgress?.(completed, total);
      }
    };

    const allTasks = Promise.all(
      Array.from({ length: Math.min(concurrency, total) }, () => worker()),
    );

    const minDelay = new Promise<void>((resolve) => {
      setTimeout(resolve, minWaitMs);
    });

    const maxDeadline = new Promise<void>((resolve) => {
      setTimeout(resolve, maxWaitMs);
    });

    // Wait for both assets + smooth minDelay, capped strictly at maxWaitMs (2s).
    // Any remaining tasks continue running cleanly in the background.
    await Promise.race([
      Promise.all([allTasks, minDelay]).then(() => undefined),
      maxDeadline,
    ]);
  }
}

export const archiveImageCache = new ArchiveImageCache();
