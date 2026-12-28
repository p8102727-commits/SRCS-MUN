import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ArchiveImageCache,
  INITIAL_PRELOAD_MAX_MS,
  getArchiveAssetDescriptors,
} from './imagePreloader.ts';

describe('imagePreloader', () => {
  it('caps the initial loading notice gate at exactly 2 seconds', () => {
    assert.equal(INITIAL_PRELOAD_MAX_MS, 2000);
  });

  it('lists every archive image including notice, logo, 8 pass faces, and 13 certificates', () => {
    const assets = getArchiveAssetDescriptors();
    assert.equal(assets.length, 23);
    assert.equal(assets.filter((item) => !item.requiresAuth).length, 2);
    assert.equal(assets.filter((item) => item.requiresAuth).length, 21);
  });

  it('caches fetched URLs and avoids duplicate requests for the same key', async () => {
    let calls = 0;
    const cache = new ArchiveImageCache(async (descriptor) => {
      calls += 1;
      return `blob:mock/${descriptor.key}`;
    });

    await cache.preloadAll('test-token', { minWaitMs: 0, maxWaitMs: 500 });
    assert.equal(calls, 23);
    assert.equal(cache.size(), 23);

    const cached = await cache.loadOne(
      { key: '/api/documents/protected/pass/1', url: '/api/documents/protected/pass/1', requiresAuth: true },
      'test-token',
    );
    assert.equal(cached, 'blob:mock//api/documents/protected/pass/1');
    assert.equal(calls, 23);
  });

  it('resolves within maxWaitMs while remaining loads finish in the background', async () => {
    let finishedSlow = false;
    const cache = new ArchiveImageCache(async (descriptor) => {
      await new Promise((resolve) => setTimeout(resolve, 160));
      if (descriptor.key.endsWith('/13')) {
        finishedSlow = true;
      }
      return `blob:mock/${descriptor.key}`;
    });

    const start = Date.now();
    await cache.preloadAll('test-token', {
      minWaitMs: 0,
      maxWaitMs: 60,
      concurrency: 2,
    });
    const elapsed = Date.now() - start;

    assert.ok(elapsed < 150, `Expected preload gate to return fast, took ${elapsed}ms`);
    assert.equal(finishedSlow, false);
  });
});
