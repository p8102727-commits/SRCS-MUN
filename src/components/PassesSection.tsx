import { useState } from 'react';
import { Expand, Lock } from 'lucide-react';
import {
  ARCHIVE_PDF_COUNTS,
  COMMITTEE_FILTERS,
  PASS_PAIRS,
  type CommitteeFilter,
  type PassPair,
} from '../data/munArchive';
import {
  countByCommittee,
  filterByCommittee,
  formatPageLabel,
} from '../utils/archiveFilter';
import { ProtectedPreview } from './ProtectedPreview';

export type PassFace = 'front' | 'back';

interface PassesSectionProps {
  sessionToken: string | null;
  passesReady: boolean;
  onAuthExpired: () => void;
  onOpenPass: (pass: PassPair, face: PassFace) => void;
}

export function PassesSection({
  sessionToken,
  passesReady,
  onAuthExpired,
  onOpenPass,
}: PassesSectionProps) {
  const [filter, setFilter] = useState<CommitteeFilter>('all');
  const [faces, setFaces] = useState<Record<string, PassFace>>({});

  const counts = countByCommittee(PASS_PAIRS);
  const visiblePasses = filterByCommittee(PASS_PAIRS, filter);

  const getFace = (passId: string): PassFace => faces[passId] ?? 'front';

  const setFace = (passId: string, face: PassFace) => {
    setFaces((prev) => ({ ...prev, [passId]: face }));
  };

  return (
    <section
      id="passes"
      aria-labelledby="passes-heading"
      className="border-t border-hairline bg-ivory py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-hairline pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-brass">
              02 · Official Passes · View Only
            </p>
            <h2
              id="passes-heading"
              className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl [text-wrap:balance]"
            >
              Delegate, Member &amp; Press Passes
            </h2>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                8 double-sided pass pages shown for preview only. Downloads and
                sharing are disabled.
              </span>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter passes by committee"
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
          {visiblePasses.map((pass) => {
            const activeFace = getFace(pass.id);
            const currentApiPath =
              activeFace === 'front' ? pass.frontApiPath : pass.backApiPath;
            const currentAlt =
              activeFace === 'front' ? pass.frontAlt : pass.backAlt;
            const currentPage =
              activeFace === 'front'
                ? pass.frontPageNumber
                : pass.backPageNumber;

            return (
              <article
                key={pass.id}
                className="flex flex-col border border-hairline bg-paper p-4 sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted">
                      {pass.passType} ·{' '}
                      <span className="tabular-nums">{pass.strength}</span>
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl font-semibold text-ink sm:text-2xl">
                      {pass.title}
                    </h3>
                  </div>

                  <div className="flex items-center bg-linen p-1">
                    <button
                      type="button"
                      onClick={() => setFace(pass.id, 'front')}
                      aria-pressed={activeFace === 'front'}
                      className={`h-8 px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                        activeFace === 'front'
                          ? 'bg-ivory text-ink shadow-xs'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      Front
                    </button>
                    <button
                      type="button"
                      onClick={() => setFace(pass.id, 'back')}
                      aria-pressed={activeFace === 'back'}
                      className={`h-8 px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                        activeFace === 'back'
                          ? 'bg-ivory text-ink shadow-xs'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      Credentials
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenPass(pass, activeFace)}
                  aria-label={`Inspect ${pass.title} ${activeFace} side in full view`}
                  className="group relative block w-full overflow-hidden border border-hairline bg-ivory text-left shadow-xs transition-colors hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <ProtectedPreview
                    apiPath={currentApiPath}
                    sessionToken={sessionToken}
                    alt={currentAlt}
                    aspectClassName="aspect-[485/306]"
                    objectFitClassName="object-cover"
                    titleFallback={pass.title}
                    allowFetch={passesReady}
                    onAuthExpired={onAuthExpired}
                  />
                </button>

                <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted">
                  <span className="tabular-nums">
                    {formatPageLabel(currentPage, ARCHIVE_PDF_COUNTS.passPages)}{' '}
                    · Preview only
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPass(pass, activeFace)}
                    className="inline-flex h-8 items-center gap-1.5 font-medium text-ink transition-colors hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
                  >
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                    Inspect pass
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
