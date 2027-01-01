import { useState } from 'react';
import { Expand, Lock } from 'lucide-react';
import {
  ARCHIVE_PDF_COUNTS,
  COMMITTEE_FILTERS,
  PARTICIPATION_CERTIFICATES,
  type CertificateItem,
  type CommitteeFilter,
} from '../data/munArchive';
import {
  countByCommittee,
  filterByCommittee,
  formatPageLabel,
} from '../utils/archiveFilter';
import { ProtectedPreview } from './ProtectedPreview';

interface ParticipationCertificatesSectionProps {
  sessionToken: string | null;
  certificatesReady: boolean;
  onAuthExpired: () => void;
  onOpenCertificate: (certificate: CertificateItem) => void;
}

export function ParticipationCertificatesSection({
  sessionToken,
  certificatesReady,
  onAuthExpired,
  onOpenCertificate,
}: ParticipationCertificatesSectionProps) {
  const [filter, setFilter] = useState<CommitteeFilter>('all');

  const counts = countByCommittee(PARTICIPATION_CERTIFICATES);
  const visibleCertificates = filterByCommittee(
    PARTICIPATION_CERTIFICATES,
    filter,
  );

  return (
    <section
      id="participation"
      aria-labelledby="participation-heading"
      className="border-t border-hairline bg-ivory py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-hairline pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-brass">
              04 · Participation Certificates · View Only
            </p>
            <h2
              id="participation-heading"
              className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl [text-wrap:balance]"
            >
              Committee Certificates of Participation
            </h2>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                4 committee participation certificates shown for preview only.
                Downloads and sharing are disabled.
              </span>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter participation certificates by committee"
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

        <div className="mt-10 grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2">
          {visibleCertificates.map((cert) => {
            const participationNumber =
              cert.pageNumber - ARCHIVE_PDF_COUNTS.awardCertificatePages;
            const pageLabel = formatPageLabel(
              participationNumber,
              ARCHIVE_PDF_COUNTS.participationCertificatePages,
            );

            return (
              <article
                key={cert.id}
                className="flex flex-col border border-hairline bg-paper p-4 sm:p-6"
              >
                <div className="mb-4 min-w-0">
                  <p className="text-xs text-muted">
                    {cert.committeeShort} · {cert.award}
                  </p>
                  <h3 className="mt-0.5 font-serif text-xl font-semibold text-ink sm:text-2xl">
                    {cert.committeeName}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenCertificate(cert)}
                  aria-label={`Preview ${cert.committeeShort} ${cert.award} certificate`}
                  className="group relative block w-full overflow-hidden border border-hairline bg-ivory text-left shadow-xs transition-colors hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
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

                <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
                  <span className="min-w-0 truncate tabular-nums">
                    {pageLabel} · {cert.signatories}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCertificate(cert)}
                    aria-label={`Inspect ${cert.committeeShort} ${cert.award}`}
                    className="inline-flex h-8 items-center gap-1.5 font-medium text-ink transition-colors hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
                  >
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                    Inspect certificate
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
