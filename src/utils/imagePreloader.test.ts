import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  INITIAL_LOAD_BUDGET_MS,
  clearImageCache,
  collectPreloadTargets,
  getCachedImageUrl,
  preloadImagesSequential,
  setCachedImageUrl,
  subscribeCachedImage,
  type LoadStage,
} from './imagePreloader.ts';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('imagePreloader', () => {
  it('sets the initial load budget to 2000ms', () => {
    assert.equal(INITIAL_LOAD_BUDGET_MS, 2000);
  });

  it('collects notice, 8 pass faces (fronts first), and 17 certificates without duplicates', () => {
    const targets = collectPreloadTargets();
    assert.equal(targets.noticeUrls.length, 2);
    assert.equal(targets.passPaths.length, 8);
    assert.equal(targets.certificatePaths.length, 17);
    assert.equal(new Set(targets.protectedPaths).size, 8 + 17);
    assert.deepEqual(targets.passPaths.slice(0, 4), [
      '/api/documents/protected/pass/1',
      '/api/documents/protected/pass/3',
      '/api/documents/protected/pass/5',
      '/api/documents/protected/pass/7',
    ]);
  });

  it('notifies subscribers when a cached Object URL becomes available', () => {
    clearImageCache();
    const received: string[] = [];
    const unsubscribe = subscribeCachedImage('/api/documents/protected/certificate/1', (url) => {
      received.push(url);
    });

    setCachedImageUrl('/api/documents/protected/certificate/1', 'blob:cert-1');
    assert.equal(getCachedImageUrl('/api/documents/protected/certificate/1'), 'blob:cert-1');
    assert.deepEqual(received, ['blob:cert-1']);

    unsubscribe();
    clearImageCache();
  });

  it('loads strictly sequentially in order: Notice -> ID Card -> Certificate', async () => {
    const events: string[] = [];
    const stages: LoadStage[] = [];

    const result = await preloadImagesSequential({
      noticeUrls: ['/notice-logo.png', '/notice-preview.webp'],
      passPaths: ['/pass/1', '/pass/2'],
      certificatePaths: ['/cert/1', '/cert/2', '/cert/3'],
      acquireSessionToken: async () => 'token-seq',
      budgetMs: 2000,
      preloadPublic: async (url) => {
        await delay(5);
        events.push(`notice:${url}`);
      },
      fetchProtected: async (path) => {
        await delay(5);
        events.push(`protected:${path}`);
        return `blob:${path}`;
      },
      onStageChange: (stage) => {
        stages.push(stage);
      },
    });

    assert.equal(result.completedWithinBudget, true);
    assert.equal(result.loaded, 7);
    assert.equal(result.total, 7);
    assert.deepEqual(stages, ['notice', 'passes', 'certificates', 'complete']);

    const lastNoticeIdx = Math.max(
      events.indexOf('notice:/notice-logo.png'),
      events.indexOf('notice:/notice-preview.webp'),
    );
    const firstPassIdx = Math.min(
      events.indexOf('protected:/pass/1'),
      events.indexOf('protected:/pass/2'),
    );
    const lastPassIdx = Math.max(
      events.indexOf('protected:/pass/1'),
      events.indexOf('protected:/pass/2'),
    );
    const firstCertIdx = Math.min(
      events.indexOf('protected:/cert/1'),
      events.indexOf('protected:/cert/2'),
      events.indexOf('protected:/cert/3'),
    );

    assert.ok(lastNoticeIdx < firstPassIdx, 'Notice must finish before ID cards start');
    assert.ok(lastPassIdx < firstCertIdx, 'ID cards must finish before Certificates start');
  });

  it('enforces the hard 2-second cap when slow requests exceed budget', async () => {
    const start = Date.now();
    const result = await preloadImagesSequential({
      noticeUrls: ['/slow-notice.png'],
      passPaths: ['/slow-pass'],
      certificatePaths: ['/slow-cert'],
      acquireSessionToken: async () => 'token-123',
      budgetMs: 80,
      preloadPublic: () => new Promise(() => undefined),
      fetchProtected: () => new Promise(() => undefined),
    });
    const elapsed = Date.now() - start;

    assert.equal(result.completedWithinBudget, false);
    assert.ok(elapsed < 400);
  });
});
