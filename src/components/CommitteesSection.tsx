import { Expand } from 'lucide-react';
import { COMMITTEES, type CommitteeInfo } from '../data/munArchive';

interface CommitteesSectionProps {
  onOpenCommittee?: (committee: CommitteeInfo) => void;
}

export function CommitteesSection({ onOpenCommittee }: CommitteesSectionProps) {
  return (
    <section
      id="committees"
      aria-labelledby="committees-heading"
      className="border-t border-hairline py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-hairline pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-brass">
              01 · Proposed Committees &amp; Agendas
            </p>
            <h2
              id="committees-heading"
              className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl [text-wrap:balance]"
            >
              Four Committees Convening in January 2027
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted">
            Open to students of Class 7 and above. Participation fee is ₹500 per
            student, and no previous MUN experience is needed.
          </p>
        </div>

        <div className="grid grid-cols-1 border-b border-hairline md:grid-cols-2 md:divide-x md:divide-hairline">
          {COMMITTEES.map((committee, index) => {
            const isBottomRow = index >= 2;
            return (
              <article
                key={committee.id}
                className={`flex flex-col justify-between gap-6 py-8 md:px-8 md:py-10 ${
                  index % 2 === 0 ? 'md:pl-0' : 'md:pr-0'
                } ${
                  index > 0 ? 'border-t border-hairline' : ''
                } ${!isBottomRow ? 'md:border-t-0' : 'md:border-t md:border-hairline'}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-medium text-forest">
                        {committee.shortName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{committee.accentLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{committee.strength}</span>
                    </div>

                    {onOpenCommittee && (
                      <button
                        type="button"
                        onClick={() => onOpenCommittee(committee)}
                        aria-label={`Open ${committee.fullName} certificate and pass`}
                        className="inline-flex h-8 items-center gap-1.5 text-xs font-medium text-ink transition-colors hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                      >
                        <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View summary</span>
                      </button>
                    )}
                  </div>

                  <h3 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-[1.7rem]">
                    {committee.fullName}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {committee.agenda}
                  </p>
                </div>

                <dl className="grid grid-cols-1 gap-3 border-t border-hairline pt-4 sm:grid-cols-2">
                  {committee.executiveBoard.map((member) => (
                    <div key={`${committee.id}-${member.role}`}>
                      <dt className="text-xs text-muted">{member.role}</dt>
                      <dd className="mt-0.5 text-sm font-medium text-ink">
                        {member.name}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
