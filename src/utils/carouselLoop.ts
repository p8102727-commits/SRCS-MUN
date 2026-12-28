/**
 * Pure modular math helpers for a zero-duplication, seamless infinite
 * circular carousel. Keeps exact N items mounted and maps each item's
 * position relative to a continuous floating-point offset.
 */

export interface CardVisualMetrics {
  /** Signed distance in card-stride units from center (0 = dead center). */
  delta: number;
  /** Absolute distance from center. */
  absDelta: number;
  /** Smooth focus curve in [0, 1], peaking at 1 when dead center. */
  focus: number;
  /** Horizontal offset in pixels relative to the stage center. */
  translateX: number;
  /** Vertical offset in pixels (negative lifts center item upward). */
  translateY: number;
  /** Scale factor (center pops up clearly larger than surrounding items). */
  scale: number;
  /** Opacity in [0, 1], fading gracefully before any wrap boundary. */
  opacity: number;
  /** Stacking order so the centered item sits cleanly above neighbors. */
  zIndex: number;
  /** Whether the card is safe to interact with / click. */
  isVisible: boolean;
}

/**
 * Normalizes any offset into [0, length).
 */
export function normalizeLoopOffset(offset: number, length: number): number {
  if (length <= 0) {
    return 0;
  }
  const mod = offset % length;
  const result = mod < 0 ? mod + length : mod;
  return result === 0 ? 0 : result;
}

/**
 * Computes the shortest signed circular distance from `offset` to `index`
 * within a ring of size `length`, returning a value in (-length/2, length/2].
 */
export function wrapSignedDelta(
  index: number,
  offset: number,
  length: number,
): number {
  if (length <= 0) {
    return 0;
  }
  const half = length / 2;
  let delta = normalizeLoopOffset(index - offset, length);
  if (delta > half) {
    delta -= length;
  }
  return delta;
}

/**
 * Computes the shortest signed step needed to move from `currentOffset`
 * to `targetIndex` around the ring.
 */
export function shortestStepDelta(
  currentOffset: number,
  targetIndex: number,
  length: number,
): number {
  return wrapSignedDelta(targetIndex, currentOffset, length);
}

/**
 * Smoothstep focus curve peaking at exact 1.0 when `absDelta === 0` and
 * settling smoothly to 0.0 once `absDelta >= radius`.
 */
export function computeCardFocus(absDelta: number, radius = 1.2): number {
  if (absDelta <= 0) {
    return 1;
  }
  if (absDelta >= radius) {
    return 0;
  }
  const t = 1 - absDelta / radius;
  return t * t * (3 - 2 * t);
}

/**
 * Returns the integer index [0, length - 1] currently closest to center.
 */
export function getNearestIndex(offset: number, length: number): number {
  if (length <= 0) {
    return 0;
  }
  return Math.round(normalizeLoopOffset(offset, length)) % length;
}

/**
 * Maps an item's ring position to GPU-composited visual transform values.
 * Outer cards fade to 0 strictly before reaching the ±length/2 wrap seam
 * so no card ever visibly jumps across the screen.
 */
export function computeCardVisuals(params: {
  index: number;
  offset: number;
  length: number;
  stridePx: number;
  stageWidthPx: number;
}): CardVisualMetrics {
  const { index, offset, length, stridePx, stageWidthPx } = params;
  const delta = wrapSignedDelta(index, offset, length);
  const absDelta = Math.abs(delta);
  const focus = computeCardFocus(absDelta, 1.15);

  const scale = 0.84 + focus * 0.24; // 0.84 side -> 1.08 center
  const translateY = (1 - focus) * 14 - focus * 10; // +14px side -> -10px lifted center
  const translateX = delta * stridePx;

  const halfLen = length / 2;
  // Fade gracefully well before the modular seam (±length/2)
  const seamStart = Math.max(0.85, halfLen - 1.15);
  const seamEnd = Math.max(seamStart + 0.1, halfLen - 0.18);
  let seamAlpha = 1;
  if (length > 1 && absDelta >= seamStart) {
    const t = Math.min(1, (absDelta - seamStart) / (seamEnd - seamStart));
    seamAlpha = 1 - t * t * (3 - 2 * t);
  }

  // Also fade cards that are clearly outside the visible horizontal viewport
  const viewportLimit = stageWidthPx * 0.5 + stridePx * 1.15;
  const edgeAlpha =
    Math.abs(translateX) > viewportLimit
      ? 0
      : Math.abs(translateX) > viewportLimit - stridePx * 0.6
        ? 1 - (Math.abs(translateX) - (viewportLimit - stridePx * 0.6)) / (stridePx * 0.6)
        : 1;

  const baseOpacity = 0.6 + focus * 0.4;
  const opacity = Math.max(0, Math.min(1, baseOpacity * seamAlpha * edgeAlpha));
  const zIndex = 10 + Math.round(focus * 40);

  return {
    delta,
    absDelta,
    focus,
    translateX,
    translateY,
    scale,
    opacity,
    zIndex,
    isVisible: opacity > 0.02,
  };
}
