import { useState } from 'react';
import { Expand, Lock } from 'lucide-react';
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
import { ProtectedPreview } from './ProtectedPreview';

interface CertificatesSectionProps {
  onOpenCertificate: (certificate: CertificateItem) => void;
}

export function CertificatesSection({
  onOpenCertificate,
}: CertificatesSectionProps) {
  const [filter, setFilter] = useState<CommitteeFilter>('all');

  const counts = countByCommittee(CERTIFICATES);
  const visibleCertificates = filterByCommittee(CERTIFICATES, filter);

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
                Custom A3 print proofs shown for preview only. Downloads are
                disabled.
              </span>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter certificates by committee"
            className="flex flex-wrap items-center gap-1 bg-linen p-1"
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

        <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCertificates.map((cert) => (
            <article key={cert.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => onOpenCertificate(cert)}
                aria-label={`Preview ${cert.committeeShort} ${cert.award} certificate`}
                className="group relative block w-full overflow-hidden border border-hairline bg-linen transition-colors hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <ProtectedPreview
                  src={cert.previewSrc}
                  alt={cert.alt}
                  aspectClassName="aspect-[1414/1000]"
                  objectFitClassName="object-cover"
                  titleFallback={`${cert.committeeShort} · ${cert.award}`}
                />
              </button>

              <div className="mt-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    <span>{cert.committeeShort}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      {formatPageLabel(
                        cert.pageNumber,
                        ARCHIVE_PDF_COUNTS.certificatePages,
                      )}
                    </span>
                  </p>
                  <h3 className="mt-0.5 font-serif text-xl font-semibold leading-snug text-ink">
                    {cert.award}
                  </h3>
                  <p className="mt-1 text-xs text-muted">{cert.signatories}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenCertificate(cert)}
                  aria-label={`Open full preview of ${cert.committeeShort} ${cert.award}`}
                  className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center border border-hairline bg-ivory text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
