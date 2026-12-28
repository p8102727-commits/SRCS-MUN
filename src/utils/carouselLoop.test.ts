import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeCardFocus,
  computeCardVisuals,
  getNearestIndex,
  normalizeLoopOffset,
  shortestStepDelta,
  wrapSignedDelta,
} from './carouselLoop.ts';

describe('carouselLoop', () => {
  it('normalizes positive and negative offsets cleanly into [0, length)', () => {
    assert.equal(normalizeLoopOffset(0, 13), 0);
    assert.equal(normalizeLoopOffset(13, 13), 0);
    assert.equal(normalizeLoopOffset(14.5, 13), 1.5);
    assert.equal(normalizeLoopOffset(-1, 13), 12);
    assert.equal(normalizeLoopOffset(-14, 13), 12);
  });

  it('produces continuous 13 -> 1 -> 2 wrap deltas without visible jumps', () => {
    // When item 13 (index 12) is dead center, item 1 (index 0) is immediately right (+1)
    assert.equal(wrapSignedDelta(12, 12, 13), 0);
    assert.equal(wrapSignedDelta(0, 12, 13), 1);
    assert.equal(wrapSignedDelta(1, 12, 13), 2);
    assert.equal(wrapSignedDelta(11, 12, 13), -1);

    // As offset crosses 12.99 -> 13.0 (0.0), deltas glide continuously with no jump
    const justBeforeWrap = wrapSignedDelta(0, 12.99, 13);
    const exactWrap = wrapSignedDelta(0, 13.0, 13);
    assert.ok(Math.abs(justBeforeWrap - 0.01) < 1e-6);
    assert.equal(exactWrap, 0);

    const prevJustBefore = wrapSignedDelta(12, 12.99, 13);
    const prevExact = wrapSignedDelta(12, 13.0, 13);
    assert.ok(Math.abs(prevJustBefore - -0.99) < 1e-6);
    assert.equal(prevExact, -1);
  });

  it('tracks the exact 1 -> 2 -> ... -> 13 -> 1 -> 2 sequence across full revolutions', () => {
    const sequence: number[] = [];
    for (let step = 0; step < 16; step += 1) {
      sequence.push(getNearestIndex(step, 13) + 1);
    }
    assert.deepEqual(sequence, [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 1, 2, 3,
    ]);
  });

  it('computes shortest modular jump between distant dots', () => {
    assert.equal(shortestStepDelta(0, 12, 13), -1);
    assert.equal(shortestStepDelta(12, 0, 13), 1);
    assert.equal(shortestStepDelta(2, 4, 13), 2);
  });

  it('scales and lifts the center item higher than adjacent items', () => {
    const center = computeCardVisuals({
      index: 4,
      offset: 4,
      length: 13,
      stridePx: 420,
      stageWidthPx: 1280,
    });
    const neighbor = computeCardVisuals({
      index: 5,
      offset: 4,
      length: 13,
      stridePx: 420,
      stageWidthPx: 1280,
    });
    const seamCard = computeCardVisuals({
      index: 10,
      offset: 4,
      length: 13,
      stridePx: 420,
      stageWidthPx: 1280,
    });

    assert.equal(computeCardFocus(0), 1);
    assert.ok(center.scale > neighbor.scale + 0.15);
    assert.ok(center.translateY < neighbor.translateY);
    assert.ok(center.opacity > neighbor.opacity);
    assert.ok(center.zIndex > neighbor.zIndex);
    // Card near the modular wrap seam fades out invisibly
    assert.equal(seamCard.opacity, 0);
  });
});
