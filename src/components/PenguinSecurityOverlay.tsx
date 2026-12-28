import { useEffect, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import {
  SECURITY_LOCK_DURATION_MS,
  isBlockedSaveShortcut,
  isScreenshotShortcut,
} from '../utils/securityPolicy';

interface PenguinSecurityOverlayProps {
  active: boolean;
  triggerCount: number;
  onTrigger: (reason: string) => void;
  onRestore: () => void;
  reason: string;
}

/**
 * Displays an animated penguin security mascot sliding into the foreground
 * while the main page blurs behind it for exactly 3 seconds whenever a
 * screenshot or print shortcut is detected.
 */
export function PenguinSecurityOverlay({
  active,
  triggerCount,
  onTrigger,
  onRestore,
  reason,
}: PenguinSecurityOverlayProps) {
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isScreenshotShortcut(event)) {
        event.preventDefault();
        event.stopPropagation();
        const isPrint =
          event.key.toLowerCase() === 'p' && (event.ctrlKey || event.metaKey);
        onTrigger(isPrint ? 'Printing disabled for view-only previews' : 'Screenshot detected');
        return;
      }

      if (isBlockedSaveShortcut(event)) {
        event.preventDefault();
        event.stopPropagation();
        onTrigger('Saving view-only pages is disabled');
      }
    };

    const handleBeforePrint = () => {
      onTrigger('Printing disabled for view-only previews');
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('beforeprint', handleBeforePrint);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, [onTrigger]);

  useEffect(() => {
    if (!active) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onRestore();
    }, SECURITY_LOCK_DURATION_MS);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, triggerCount, onRestore]);

  if (!active) {
    return null;
  }

  return (
    <div
      key={triggerCount}
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-labelledby="penguin-guard-title"
      className="penguin-overlay-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-[#141210]/55 p-4 backdrop-blur-md"
    >
      <div className="penguin-foreground-card relative flex w-full max-w-md flex-col items-center border border-hairline bg-ivory px-6 py-8 text-center shadow-2xl sm:px-8 sm:py-10">
        <div className="penguin-mascot-stage mb-4 flex items-center justify-center">
          <svg
            viewBox="0 0 220 220"
            className="h-44 w-44 sm:h-52 sm:w-52"
            role="img"
            aria-label="Animated penguin security mascot raising a stop shield"
          >
            {/* Soft shadow under feet */}
            <ellipse cx="110" cy="198" rx="56" ry="10" fill="#d9d3c7" opacity="0.85" />

            {/* Left & Right Feet */}
            <g className="penguin-foot-left">
              <ellipse cx="86" cy="190" rx="20" ry="9" fill="#c98a2c" />
              <ellipse cx="86" cy="188" rx="18" ry="6" fill="#e0a43b" />
            </g>
            <g className="penguin-foot-right">
              <ellipse cx="134" cy="190" rx="20" ry="9" fill="#c98a2c" />
              <ellipse cx="134" cy="188" rx="18" ry="6" fill="#e0a43b" />
            </g>

            {/* Left Wing (waving halt) */}
            <g className="penguin-wing-wave">
              <path
                d="M64 102 C30 98, 22 128, 34 156 C41 168, 56 154, 66 132 Z"
                fill="#1e1c18"
              />
              <path
                d="M54 114 C36 116, 33 136, 40 149 C45 151, 52 140, 58 126 Z"
                fill="#2f3a34"
              />
            </g>

            {/* Right Wing holding shield */}
            <g className="penguin-wing-shield">
              <path
                d="M156 102 C188 98, 198 126, 186 152 C178 164, 162 150, 154 130 Z"
                fill="#1e1c18"
              />
            </g>

            {/* Body */}
            <ellipse cx="110" cy="126" rx="54" ry="66" fill="#1e1c18" />
            {/* Belly */}
            <ellipse cx="110" cy="136" rx="38" ry="48" fill="#fdfcf9" />

            {/* Forest Green SRCS MUN Scarf / Tie accent */}
            <path
              d="M72 90 Q110 104 148 90 L144 100 Q110 113 76 100 Z"
              fill="#1f3b2e"
            />
            <path d="M124 98 L138 95 L142 126 L128 128 Z" fill="#1f3b2e" />
            <path d="M128 122 L141 120" stroke="#8a6922" strokeWidth="2.5" />

            {/* Head */}
            <circle cx="110" cy="66" r="40" fill="#1e1c18" />
            {/* Face Patch */}
            <ellipse cx="96" cy="68" rx="18" ry="20" fill="#fdfcf9" />
            <ellipse cx="124" cy="68" rx="18" ry="20" fill="#fdfcf9" />

            {/* Determined eyebrows */}
            <path d="M84 53 L100 58" stroke="#1e1c18" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M136 53 L120 58" stroke="#1e1c18" strokeWidth="3.5" strokeLinecap="round" />

            {/* Eyes */}
            <circle cx="96" cy="66" r="5.5" fill="#1e1c18" />
            <circle cx="97.5" cy="64" r="1.8" fill="#fdfcf9" />
            <circle cx="124" cy="66" r="5.5" fill="#1e1c18" />
            <circle cx="125.5" cy="64" r="1.8" fill="#fdfcf9" />

            {/* Beak */}
            <path
              d="M100 76 Q110 71 120 76 L110 92 Z"
              fill="#e0a43b"
              stroke="#b67d1e"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* Rosy cheeks */}
            <ellipse cx="80" cy="76" rx="5" ry="3" fill="#d9a594" opacity="0.55" />
            <ellipse cx="140" cy="76" rx="5" ry="3" fill="#d9a594" opacity="0.55" />

            {/* Mini Brass & Forest Security Shield */}
            <g transform="translate(132 108)">
              <path
                d="M22 0 L42 8 V24 C42 38 33 49 22 54 C11 49 2 38 2 24 V8 Z"
                fill="#1f3b2e"
                stroke="#8a6922"
                strokeWidth="3"
              />
              <path
                d="M16 26 L20 30 L29 20"
                fill="none"
                stroke="#fdfcf9"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brass">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>View Only</span>
        </div>

        <h2
          id="penguin-guard-title"
          className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink"
        >
          No Screenshots Allowed
        </h2>

        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          {reason}. Delegate passes and certificates are view-only. The page will
          restore automatically in 3 seconds.
        </p>

        <div
          className="mt-6 h-1.5 w-full overflow-hidden bg-linen"
          aria-hidden="true"
        >
          <div className="penguin-countdown-bar h-full w-full bg-forest" />
        </div>

        <p className="mt-2 text-xs text-muted">
          Only the Official Announcement Notice may be downloaded or shared.
        </p>
      </div>
    </div>
  );
}
