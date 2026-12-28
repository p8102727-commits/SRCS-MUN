import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, Lock, X } from 'lucide-react';
import { canDownloadDocument } from '../utils/archiveFilter';
import type { ArchiveDocumentKind } from '../data/munArchive';

export interface LightboxEntry {
  kind: ArchiveDocumentKind;
  title: string;
  subtitle: string;
  previewSrc: string;
  alt: string;
  meta: string;
  downloadSrc?: string;
  downloadFilename?: string;
}

interface DocumentLightboxProps {
  entries: LightboxEntry[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (delta: number) => void;
  onNoticeDownload?: () => void;
}

export function DocumentLightbox({
  entries,
  activeIndex,
  onClose,
  onNavigate,
  onNoticeDownload,
}: DocumentLightboxProps) {
  const isOpen = activeIndex !== null && entries[activeIndex] !== undefined;
  const current = isOpen ? entries[activeIndex] : null;
  const canNavigate = entries.length > 1;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && canNavigate) {
        onNavigate(1);
      } else if (event.key === 'ArrowLeft' && canNavigate) {
        onNavigate(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, canNavigate, onClose, onNavigate]);

  if (!isOpen || !current) {
    return null;
  }

  const isDownloadable =
    canDownloadDocument(current.kind) &&
    Boolean(current.downloadSrc) &&
    Boolean(current.downloadFilename);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/85 p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden bg-ivory text-ink shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="lightbox-title"
              className="truncate font-serif text-2xl font-semibold text-ink"
            >
              {current.title}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {current.subtitle} · {current.meta}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document preview"
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-hairline bg-paper text-ink transition-colors hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          className={`relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-linen p-4 sm:p-6 ${
            isDownloadable ? '' : 'protected-preview-surface'
          }`}
          onContextMenu={isDownloadable ? undefined : (event) => event.preventDefault()}
        >
          <img
            src={current.previewSrc}
            alt={current.alt}
            draggable={isDownloadable}
            referrerPolicy="no-referrer"
            className="max-h-[66vh] w-auto max-w-full object-contain shadow-md"
          />
          {!isDownloadable && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-10"
              onContextMenu={(event) => event.preventDefault()}
              onDragStart={(event) => event.preventDefault()}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-muted">
            {isDownloadable ? (
              <span>Original PNG image · Ready to share on WhatsApp</span>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Preview only · Downloads disabled for this document</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {canNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate(-1)}
                  aria-label="Previous document"
                  className="inline-flex h-10 items-center gap-1.5 border border-hairline bg-paper px-3.5 text-xs font-medium text-ink transition-colors hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(1)}
                  aria-label="Next document"
                  className="inline-flex h-10 items-center gap-1.5 border border-hairline bg-paper px-3.5 text-xs font-medium text-ink transition-colors hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}

            {isDownloadable && current.downloadSrc && current.downloadFilename && (
              <a
                href={current.downloadSrc}
                download={current.downloadFilename}
                onClick={onNoticeDownload}
                className="inline-flex h-10 items-center gap-2 bg-forest px-4 text-xs font-medium text-ivory transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download notice to send on WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
