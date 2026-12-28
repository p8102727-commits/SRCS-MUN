import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INITIAL_LOAD_BUDGET_MS,
  collectPreloadTargets,
  getCachedImageUrl,
  preloadImagesWithBudget,
  setCachedImageUrl,
  clearImageCache,
} from './imagePreloader.ts';

describe('imagePreloader', () => {
  it('sets the initial load budget to 2000ms', () => {
    assert.equal(INITIAL_LOAD_BUDGET_MS, 2000);
  });

  it('collects logo, notice preview, 8 pass faces, and 13 certificates without duplicates', () => {
    const targets = collectPreloadTargets();
    assert.equal(targets.publicUrls.length, 2);
    assert.equal(targets.protectedPaths.length, 8 + 13);
    assert.equal(new Set(targets.protectedPaths).size, 21);
  });

  it('stores and retrieves cached object URLs cleanly', () => {
    clearImageCache();
    assert.equal(getCachedImageUrl('/api/documents/protected/pass/1'), null);
    setCachedImageUrl('/api/documents/protected/pass/1', 'blob:pass-1');
    assert.equal(getCachedImageUrl('/api/documents/protected/pass/1'), 'blob:pass-1');
    clearImageCache();
    assert.equal(getCachedImageUrl('/api/documents/protected/pass/1'), null);
  });

  it('completes within budget and tracks full progress when assets load quickly', async () => {
    const progressEvents: number[] = [];
    const result = await preloadImagesWithBudget({
      publicUrls: ['/a.png', '/b.jpg'],
      protectedPaths: ['/p/1', '/p/2', '/p/3'],
      sessionToken: 'token-123',
      budgetMs: 2000,
      preloadPublic: async () => undefined,
      fetchProtected: async () => 'blob:ok',
      onProgress: (p) => progressEvents.push(p.loaded),
    });

    assert.equal(result.completedWithinBudget, true);
    assert.equal(result.total, 5);
    assert.equal(result.loaded, 5);
    assert.equal(progressEvents.at(-1), 5);
  });

  it('enforces the hard 2-second cap when slow requests exceed budget', async () => {
    const start = Date.now();
    const result = await preloadImagesWithBudget({
      publicUrls: ['/slow.png'],
      protectedPaths: ['/slow-pass'],
      sessionToken: 'token-123',
      budgetMs: 80,
      preloadPublic: () => new Promise(() => undefined),
      fetchProtected: () => new Promise(() => undefined),
    });
    const elapsed = Date.now() - start;

    assert.equal(result.completedWithinBudget, false);
    assert.ok(elapsed < 400);
  });
});
