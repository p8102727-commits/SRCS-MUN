import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SECURITY_LOCK_DURATION_MS,
  canShareDocument,
  isBlockedSaveShortcut,
  isDownloadAllowed,
  isScreenshotShortcut,
} from './securityPolicy.ts';

describe('securityPolicy', () => {
  it('sets the penguin overlay lock duration to exactly 3 seconds', () => {
    assert.equal(SECURITY_LOCK_DURATION_MS, 3000);
  });

  it('allows downloading and sharing only for the announcement notice', () => {
    assert.equal(isDownloadAllowed('notice'), true);
    assert.equal(isDownloadAllowed('pass'), false);
    assert.equal(isDownloadAllowed('certificate'), false);

    assert.equal(canShareDocument('notice'), true);
    assert.equal(canShareDocument('pass'), false);
    assert.equal(canShareDocument('certificate'), false);
  });

  it('detects PrintScreen, macOS screenshot chords, Ctrl/Cmd+Shift+S, and print shortcuts', () => {
    assert.equal(isScreenshotShortcut({ key: 'PrintScreen' }), true);
    assert.equal(isScreenshotShortcut({ key: 'Dead', code: 'PrintScreen' }), true);
    assert.equal(isScreenshotShortcut({ key: '3', metaKey: true, shiftKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: '4', metaKey: true, shiftKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: '5', metaKey: true, shiftKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: '6', metaKey: true, shiftKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: 'S', metaKey: true, shiftKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: 's', ctrlKey: true, shiftKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: 'p', ctrlKey: true }), true);
    assert.equal(isScreenshotShortcut({ key: 'p', metaKey: true }), true);
  });

  it('ignores normal navigation keys for screenshot detection', () => {
    assert.equal(isScreenshotShortcut({ key: 'ArrowRight' }), false);
    assert.equal(isScreenshotShortcut({ key: 'ArrowLeft' }), false);
    assert.equal(isScreenshotShortcut({ key: 'Escape' }), false);
    assert.equal(isScreenshotShortcut({ key: 'Enter' }), false);
    assert.equal(isScreenshotShortcut({ key: 's' }), false);
    assert.equal(isScreenshotShortcut({ key: 's', ctrlKey: true }), false);
  });

  it('blocks Ctrl/Cmd+S save shortcut without blocking plain S or Ctrl+Shift+S', () => {
    assert.equal(isBlockedSaveShortcut({ key: 's', ctrlKey: true }), true);
    assert.equal(isBlockedSaveShortcut({ key: 'S', metaKey: true }), true);
    assert.equal(isBlockedSaveShortcut({ key: 's' }), false);
    assert.equal(isBlockedSaveShortcut({ key: 's', ctrlKey: true, shiftKey: true }), false);
  });
});
