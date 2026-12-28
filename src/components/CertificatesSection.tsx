import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Lock,
  Pause,
  Play,
} from 'lucide-react';
import {
  ARCHIVE_PDF_COUNTS,
  CERTIFICATES,
  COMMITTEE_FILTERS,
  type CertificateItem,
  type CommitteeFilter,
} from '../data/munArchive';
import {
  countByCommittee,
  filterByCommittee,
  formatPageLabel,
} from '../utils/archiveFilter';
import {
  computeCardVisuals,
  getNearestIndex,
  normalizeLoopOffset,
  shortestStepDelta,
} from '../utils/carouselLoop';
import { ProtectedPreview } from './ProtectedPreview';

interface CertificatesSectionProps {
  sessionToken: string | null;
  certificatesReady: boolean;
  onAuthExpired: () => void;
  onOpenCertificate: (certificate: CertificateItem) => void;
}

interface StageMetrics {
  stageWidth: number;
  cardWidth: number;
  stride: number;
  stageHeight: number;
}

interface ActiveTween {
  startOffset: number;
  delta: number;
  startTime: number;
  durationMs: number;
}

const AUTO_SPEED_ITEMS_PER_SEC = 0.34;
const TWEEN_DURATION_MS = 480;

function computeStageMetrics(width: number): StageMetrics {
  const safeWidth = Math.max(300, width);
  let cardWidth: number;
  let gap: number;

  if (safeWidth < 560) {
    cardWidth = Math.min(300, Math.max(244, Math.round(safeWidth * 0.72)));
    gap = 18;
  } else if (safeWidth < 960) {
    cardWidth = Math.min(380, Math.max(310, Math.round(safeWidth * 0.48)));
    gap = 24;
  } else {
    cardWidth = Math.min(430, Math.max(360, Math.round(safeWidth * 0.34)));
    gap = 28;
  }

  const stride = Math.round(cardWidth * 0.99 + gap);
  const imageHeight = Math.round((cardWidth * 1000) / 1414);
  const stageHeight = Math.round(imageHeight * 1.08 + 148);

  return { stageWidth: safeWidth, cardWidth, stride, stageHeight };
}

export function CertificatesSection({
  sessionToken,
  certificatesReady,
  onAuthExpired,
  onOpenCertificate,
}: CertificatesSectionProps) {
  const [filter, setFilter] = useState<CommitteeFilter>('all');
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') {
      return true;
    }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [metrics, setMetrics] = useState<StageMetrics>(() =>
    computeStageMetrics(1200),
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const frameRefs = useRef<Array<HTMLDivElement | null>>([]);

  const offsetRef = useRef(0);
  const activeSlideRef = useRef(0);
  const tweenRef = useRef<ActiveTween | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const metricsRef = useRef(metrics);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startOffset: number;
    movedPx: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startOffset: 0,
    movedPx: 0,
  });
  const suppressClickRef = useRef(false);

  const counts = countByCommittee(CERTIFICATES);
  const visibleCertificates = filterByCommittee(CERTIFICATES, filter);
  const itemCount = visibleCertificates.length;

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  const applyFrame = useCallback(
    (offset: number, count: number, stageMetrics: StageMetrics) => {
      if (count <= 0) {
        return;
      }
      const { stageWidth, stride } = stageMetrics;

      for (let i = 0; i < count; i += 1) {
        const node = cardRefs.current[i];
        if (!node) {
          continue;
        }
        const visuals = computeCardVisuals({
          index: i,
          offset,
          length: count,
          stridePx: stride,
          stageWidthPx: stageWidth,
        });

        node.style.transform = `translate3d(calc(-50% + ${visuals.translateX.toFixed(2)}px), ${visuals.translateY.toFixed(2)}px, 0) scale(${visuals.scale.toFixed(4)})`;
        node.style.opacity = visuals.opacity.toFixed(3);
        node.style.zIndex = String(visuals.zIndex);
        node.style.pointerEvents = visuals.isVisible ? 'auto' : 'none';
        node.style.visibility = visuals.isVisible ? 'visible' : 'hidden';

        const frame = frameRefs.current[i];
        if (frame) {
          const isCentered = visuals.absDelta < 0.42;
          frame.dataset.centered = isCentered ? 'true' : 'false';
        }
      }

      const nearest = getNearestIndex(offset, count);
      if (nearest !== activeSlideRef.current) {
        activeSlideRef.current = nearest;
        setActiveSlide(nearest);
      }
    },
    [],
  );

  // Measure container responsively
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }
    const updateSize = () => {
      const next = computeStageMetrics(stage.clientWidth);
      metricsRef.current = next;
      setMetrics(next);
      applyFrame(offsetRef.current, itemCount, next);
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [applyFrame, itemCount]);

  // Reset ring cleanly when committee filter changes
  useEffect(() => {
    offsetRef.current = 0;
    activeSlideRef.current = 0;
    tweenRef.current = null;
    setActiveSlide(0);
    cardRefs.current = cardRefs.current.slice(0, itemCount);
    frameRefs.current = frameRefs.current.slice(0, itemCount);
    applyFrame(0, itemCount, metricsRef.current);
  }, [filter, itemCount, applyFrame]);

  // Continuous seamless infinite rAF loop (zero React re-renders per frame)
  useEffect(() => {
    if (itemCount <= 1) {
      applyFrame(0, itemCount, metricsRef.current);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!dragRef.current.active) {
        const tween = tweenRef.current;
        if (tween) {
          const progress = Math.min(1, (now - tween.startTime) / tween.durationMs);
          const eased = 1 - Math.pow(1 - progress, 3);
          offsetRef.current = normalizeLoopOffset(
            tween.startOffset + tween.delta * eased,
            itemCount,
          );
          if (progress >= 1) {
            tweenRef.current = null;
          }
        } else if (isPlayingRef.current) {
          offsetRef.current = normalizeLoopOffset(
            offsetRef.current + AUTO_SPEED_ITEMS_PER_SEC * dtSec,
            itemCount,
          );
        }
      }

      applyFrame(offsetRef.current, itemCount, metricsRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [itemCount, applyFrame]);

  const animateBy = useCallback(
    (delta: number) => {
      if (itemCount <= 1) {
        return;
      }
      const targetIndex = normalizeLoopOffset(
        Math.round(offsetRef.current) + delta,
        itemCount,
      );
      const step = shortestStepDelta(offsetRef.current, targetIndex, itemCount);
      tweenRef.current = {
        startOffset: offsetRef.current,
        delta: step,
        startTime: performance.now(),
        durationMs: TWEEN_DURATION_MS,
      };
    },
    [itemCount],
  );

  const animateToIndex = useCallback(
    (index: number) => {
      if (itemCount <= 1) {
        return;
      }
      const step = shortestStepDelta(offsetRef.current, index, itemCount);
      tweenRef.current = {
        startOffset: offsetRef.current,
        delta: step,
        startTime: performance.now(),
        durationMs: TWEEN_DURATION_MS,
      };
    },
    [itemCount],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (itemCount <= 1) {
        return;
      }
      // Allow interactive buttons inside cards to receive direct clicks
      const target = event.target as HTMLElement | null;
      if (target && target.closest('button') && event.pointerType === 'mouse') {
        // Still allow mouse drag starting on image/card button; click suppression handles drag vs tap
      }
      tweenRef.current = null;
      suppressClickRef.current = false;
      dragRef.current = {
        active: true,
        pointerId: event.pointerId,
        startX: event.clientX,
        startOffset: offsetRef.current,
        movedPx: 0,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [itemCount],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== event.pointerId) {
        return;
      }
      const dx = event.clientX - drag.startX;
      drag.movedPx = Math.max(drag.movedPx, Math.abs(dx));
      if (drag.movedPx > 8) {
        suppressClickRef.current = true;
      }
      const next = normalizeLoopOffset(
        drag.startOffset - dx / metricsRef.current.stride,
        itemCount,
      );
      offsetRef.current = next;
      applyFrame(next, itemCount, metricsRef.current);
    },
    [itemCount, applyFrame],
  );

  const finishDrag = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== event.pointerId) {
        return;
      }
      drag.active = false;
      drag.pointerId = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      if (drag.movedPx > 8) {
        // Gently settle onto nearest certificate before resuming continuous loop
        const nearest = getNearestIndex(offsetRef.current, itemCount);
        const step = shortestStepDelta(offsetRef.current, nearest, itemCount);
        if (Math.abs(step) > 0.02) {
          tweenRef.current = {
            startOffset: offsetRef.current,
            delta: step,
            startTime: performance.now(),
            durationMs: 280,
          };
        }
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      } else {
        suppressClickRef.current = false;
      }
    },
    [itemCount],
  );

  const handleWheel = useCallback(
    (event: React.WheelEvent<HTMLDivElement>) => {
      if (itemCount <= 1) {
        return;
      }
      // Only handle horizontal trackpad gestures or Shift+Wheel; never block normal page scroll
      const horizontalDelta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.shiftKey
            ? event.deltaY
            : 0;

      if (Math.abs(horizontalDelta) < 1) {
        return;
      }
      event.preventDefault();
      tweenRef.current = null;
      offsetRef.current = normalizeLoopOffset(
        offsetRef.current + horizontalDelta / metricsRef.current.stride,
        itemCount,
      );
      applyFrame(offsetRef.current, itemCount, metricsRef.current);
    },
    [itemCount, applyFrame],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        animateBy(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        animateBy(-1);
      } else if (event.key === ' ' && event.target === event.currentTarget) {
        event.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    },
    [animateBy],
  );

  const handleCardOpen = useCallback(
    (cert: CertificateItem, index: number) => {
      if (suppressClickRef.current) {
        return;
      }
      const nearest = getNearestIndex(offsetRef.current, itemCount);
      if (index !== nearest) {
        animateToIndex(index);
        return;
      }
      onOpenCertificate(cert);
    },
    [itemCount, animateToIndex, onOpenCertificate],
  );

  const activeCert = visibleCertificates[activeSlide];

  return (
    <section
      id="certificates"
      aria-labelledby="certificates-heading"
      className="border-t border-hairline py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-hairline pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-brass">
              03 · Committee Certificates · View Only
            </p>
            <h2
              id="certificates-heading"
              className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl [text-wrap:balance]"
            >
              All 13 Award Certificate Templates
            </h2>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Continuous infinite showcase of custom A3 print proofs.
                Downloads and sharing are disabled.
              </span>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter certificates by committee"
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto bg-linen p-1"
          >
            {COMMITTEE_FILTERS.map((tab) => {
              const isActive = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFilter(tab.id)}
                  className={`h-9 px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                    isActive
                      ? 'bg-ivory text-ink shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}{' '}
                  <span className="tabular-nums opacity-75">
                    ({counts[tab.id]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Carousel toolbar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted tabular-nums">
            Center:{' '}
            <span className="font-medium text-ink">
              {activeSlide + 1} / {itemCount}
            </span>
            {activeCert ? (
              <>
                {' · '}
                <span className="text-ink">
                  {activeCert.committeeShort} — {activeCert.award}
                </span>
              </>
            ) : null}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-pressed={!isPlaying}
              aria-label={
                isPlaying
                  ? 'Pause automatic carousel loop'
                  : 'Resume automatic carousel loop'
              }
              className="inline-flex h-10 items-center gap-1.5 border border-hairline bg-ivory px-3 text-xs font-medium text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => animateBy(-1)}
              aria-label="Previous certificate"
              className="inline-flex h-10 w-10 items-center justify-center border border-hairline bg-ivory text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => animateBy(1)}
              aria-label="Next certificate"
              className="inline-flex h-10 w-10 items-center justify-center border border-hairline bg-ivory text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Full-bleed edge-faded circular stage (exact N items, zero duplicates) */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Award certificate templates infinite carousel"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        style={{ height: `${metrics.stageHeight}px`, touchAction: 'pan-y pinch-zoom' }}
        className="certificate-loop-stage relative mx-auto mt-6 w-full max-w-[1600px] cursor-grab overflow-hidden select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
      >
        {visibleCertificates.map((cert, index) => (
          <article
            key={cert.id}
            ref={(node) => {
              cardRefs.current[index] = node;
            }}
            data-cert-index={index}
            aria-label={`${index + 1} of ${itemCount}: ${cert.committeeShort} ${cert.award}`}
            style={{
              width: `${metrics.cardWidth}px`,
              left: '50%',
              top: '26px',
              transform: 'translate3d(-50%, 0, 0) scale(0.84)',
              willChange: 'transform, opacity',
            }}
            className="certificate-loop-card absolute flex flex-col"
          >
            <div
              ref={(node) => {
                frameRefs.current[index] = node;
              }}
              data-centered={index === activeSlide ? 'true' : 'false'}
              className="certificate-loop-frame border border-hairline bg-ivory p-2.5 sm:p-3"
            >
              <button
                type="button"
                onClick={() => handleCardOpen(cert, index)}
                aria-label={`Preview ${cert.committeeShort} ${cert.award} certificate`}
                className="group relative block w-full overflow-hidden border border-hairline bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <ProtectedPreview
                  apiPath={cert.apiPath}
                  sessionToken={sessionToken}
                  alt={cert.alt}
                  aspectClassName="aspect-[1414/1000]"
                  objectFitClassName="object-cover"
                  titleFallback={`${cert.committeeShort} · ${cert.award}`}
                  allowFetch={certificatesReady}
                  onAuthExpired={onAuthExpired}
                />
              </button>

              <div className="mt-3 flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted sm:text-xs">
                    <span>{cert.committeeShort}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      {formatPageLabel(
                        cert.pageNumber,
                        ARCHIVE_PDF_COUNTS.certificatePages,
                      )}
                    </span>
                  </p>
                  <h3 className="mt-0.5 truncate font-serif text-lg font-semibold leading-snug text-ink sm:text-xl">
                    {cert.award}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] text-muted sm:text-xs">
                    {cert.signatories}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!suppressClickRef.current) {
                      onOpenCertificate(cert);
                    }
                  }}
                  aria-label={`Open full preview of ${cert.committeeShort} ${cert.award}`}
                  className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center border border-hairline bg-paper text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:h-9 sm:w-9"
                >
                  <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination dots */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {itemCount > 1 && (
          <div
            aria-label="Certificate carousel pagination"
            className="mt-2 flex flex-wrap items-center justify-center gap-2"
          >
            {visibleCertificates.map((cert, index) => {
              const isCurrent = index === activeSlide;
              return (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => animateToIndex(index)}
                  aria-label={`Go to ${index + 1}: ${cert.committeeShort} ${cert.award}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`h-2 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                    isCurrent
                      ? 'w-7 bg-forest'
                      : 'w-2 bg-hairline hover:bg-muted'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
