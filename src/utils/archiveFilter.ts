import type { ArchiveDocumentKind, CommitteeFilter, CommitteeId } from '../data/munArchive';

export interface FilterableByCommittee {
  committeeId: CommitteeId;
}

export function filterByCommittee<T extends FilterableByCommittee>(
  items: readonly T[],
  filter: CommitteeFilter,
): T[] {
  if (filter === 'all') {
    return [...items];
  }
  return items.filter((item) => item.committeeId === filter);
}

export function countByCommittee<T extends FilterableByCommittee>(
  items: readonly T[],
): Record<CommitteeFilter, number> {
  const counts: Record<CommitteeFilter, number> = {
    all: items.length,
    unw: 0,
    unsc: 0,
    jpc: 0,
    ip: 0,
  };
  for (const item of items) {
    counts[item.committeeId] += 1;
  }
  return counts;
}

export function canDownloadDocument(kind: ArchiveDocumentKind): boolean {
  return kind === 'notice';
}

export function stepIndex(current: number, delta: number, length: number): number {
  if (length <= 0) {
    return 0;
  }
  return ((current + delta) % length + length) % length;
}

export function formatPageLabel(pageNumber: number, totalPages: number): string {
  return `Page ${pageNumber} of ${totalPages}`;
}
