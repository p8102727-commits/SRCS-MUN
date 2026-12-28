import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, Share2, X } from 'lucide-react';
import type {
  CertificateItem,
  CommitteeInfo,
  NoticeAsset,
  PassPair,
} from '../data/munArchive';
import { EncryptedImage } from './EncryptedImage';

export type LightboxView =
  | {
      kind: 'notice';
      notice: NoticeAsset;
    }
  | {
      kind: 'committee';
      committee: CommitteeInfo;
      certificates: CertificateItem[];
      certificateIndex: number;
      pass: PassPair;
    }
  | null;

interface DocumentLightboxProps {
  view: LightboxView;
  sessionToken: string | null;
  onAuthExpired: () => void;
  onClose: () => void;
  onStepCertificate: (delta: number) => void;
  onNoticeDownload?: () => void;
  onNoticeShare?: () => void;
}

export function DocumentLightbox({
  view,
  sessionToken,
  onAuthExpired,
  onClose,
  onStepCertificate,
  onNoticeDownload,
  onNoticeShare,
}: DocumentLightboxProps) {
  const isOpen = view !== null;
  const canStepCert =
    view?.kind === 'committee' && view.certificates.length > 1;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && canStepCert) {
        onStepCertificate(1);
      } else if (event.key === 'ArrowLeft' && canStepCert) {
        onStepCertificate(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, canStepCert, onClose, onStepCertificate]);

  if (!view) {
    return null;
  }

  if (view.kind === 'notice') {
    const { notice } = view;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/85 p-3 sm:p-6"
        onClick={onClose}
      >
        <div
          className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden bg-ivory text-ink shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2
                id="lightbox-title"
                className="truncate font-serif text-xl font-semibold text-ink sm:text-2xl"
              >
                {notice.title}
              </h2>
              <p className="mt-0.5 text-xs text-muted">{notice.subtitle}</p>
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

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-linen p-4 sm:p-6">
            <img
              src={notice.previewSrc}
              alt="Shri Ram Centennial School Patna Model United Nations January 2027 announcement notice"
              draggable={true}
              referrerPolicy="no-referrer"
              className="max-h-[68vh] w-auto max-w-full object-contain shadow-md"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline px-5 py-3.5 sm:px-6">
            {onNoticeShare && (
              <button
                type="button"
                onClick={onNoticeShare}
                className="inline-flex h-10 items-center gap-2 border border-hairline bg-paper px-3.5 text-xs font-medium text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Share notice
              </button>
            )}
            <a
              href={notice.downloadSrc}
              download={notice.downloadFilename}
              onClick={onNoticeDownload}
              className="inline-flex h-10 items-center gap-2 bg-forest px-4 text-xs font-medium text-ivory transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download notice to send on WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  const { committee, certificates, certificateIndex, pass } = view;
  const activeCertificate =
    certificates[certificateIndex] ?? certificates[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/85 p-3 sm:p-6"
      onClick={onClose}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        className="protected-preview-surface relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden bg-ivory text-ink shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        onCopy={(event) => event.preventDefault()}
      >
        {/* 1. Committee: name and what it is */}
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0">
            <h2
              id="lightbox-title"
              className="font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl"
            >
              {committee.fullName}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
              {committee.agenda}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-hairline bg-paper text-ink transition-colors hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 2. Certificate (with rank/designation) + 3. ID Card / Pass (Front & Back) */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Certificate with Rank / Designation */}
            <section className="lg:col-span-7" aria-label="Certificate">
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-widest text-muted">
                  Certificate
                </p>

                {canStepCert && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onStepCertificate(-1)}
                      aria-label="Previous certificate rank"
                      className="inline-flex h-7 w-7 items-center justify-center border border-hairline bg-paper text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStepCertificate(1)}
                      aria-label="Next certificate rank"
                      className="inline-flex h-7 w-7 items-center justify-center border border-hairline bg-paper text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <div className="relative aspect-[1414/1000] w-full overflow-hidden border border-hairline bg-linen">
                <EncryptedImage
                  apiPath={activeCertificate.apiPath}
                  sessionToken={sessionToken}
                  alt={activeCertificate.alt}
                  titleFallback={activeCertificate.award}
                  objectFitClassName="object-contain"
                  onAuthExpired={onAuthExpired}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 z-10"
                  onContextMenu={(event) => event.preventDefault()}
                  onDragStart={(event) => event.preventDefault()}
                />
              </div>

              <p className="mt-2.5 text-sm text-muted">
                Rank / Designation:{' '}
                <span className="font-medium text-ink">
                  {activeCertificate.award}
                </span>
              </p>
            </section>

            {/* Committee ID Card / Pass — Both Front & Back */}
            <section className="lg:col-span-5" aria-label="Committee ID Card / Pass">
              <p className="mb-2.5 text-xs font-medium uppercase tracking-widest text-muted">
                ID Card / Pass
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <div>
                  <div className="relative aspect-[485/306] w-full overflow-hidden border border-hairline bg-linen">
                    <EncryptedImage
                      apiPath={pass.frontApiPath}
                      sessionToken={sessionToken}
                      alt={pass.frontAlt}
                      titleFallback={`${committee.shortName} Front`}
                      objectFitClassName="object-cover"
                      onAuthExpired={onAuthExpired}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 z-10"
                      onContextMenu={(event) => event.preventDefault()}
                      onDragStart={(event) => event.preventDefault()}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">Front</p>
                </div>

                <div>
                  <div className="relative aspect-[485/306] w-full overflow-hidden border border-hairline bg-linen">
                    <EncryptedImage
                      apiPath={pass.backApiPath}
                      sessionToken={sessionToken}
                      alt={pass.backAlt}
                      titleFallback={`${committee.shortName} Back`}
                      objectFitClassName="object-cover"
                      onAuthExpired={onAuthExpired}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 z-10"
                      onContextMenu={(event) => event.preventDefault()}
                      onDragStart={(event) => event.preventDefault()}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">Back</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
