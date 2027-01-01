import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHIVE_PDF_COUNTS,
  AWARD_CERTIFICATES,
  CERTIFICATES,
  NOTICE_ASSET,
  PARTICIPATION_CERTIFICATES,
  PASS_PAIRS,
} from '../data/munArchive';
import {
  canDownloadDocument,
  countByCommittee,
  filterByCommittee,
  formatPageLabel,
  stepIndex,
} from './archiveFilter';

test('only the announcement notice image is downloadable', () => {
  assert.equal(canDownloadDocument('notice'), true);
  assert.equal(canDownloadDocument('pass'), false);
  assert.equal(canDownloadDocument('certificate'), false);

  assert.equal(NOTICE_ASSET.downloadable, true);
  assert.ok(CERTIFICATES.every((cert) => cert.downloadable === false));
  assert.ok(PASS_PAIRS.every((pass) => pass.downloadable === false));
});

test('award and participation certificate catalogs match expected committee counts', () => {
  assert.equal(AWARD_CERTIFICATES.length, ARCHIVE_PDF_COUNTS.awardCertificatePages);
  assert.equal(
    PARTICIPATION_CERTIFICATES.length,
    ARCHIVE_PDF_COUNTS.participationCertificatePages,
  );
  assert.equal(CERTIFICATES.length, ARCHIVE_PDF_COUNTS.certificatePages);

  const awardCounts = countByCommittee(AWARD_CERTIFICATES);
  assert.equal(awardCounts.all, 13);
  assert.equal(awardCounts.unw, 3);
  assert.equal(awardCounts.unsc, 3);
  assert.equal(awardCounts.jpc, 3);
  assert.equal(awardCounts.ip, 4);

  const participationCounts = countByCommittee(PARTICIPATION_CERTIFICATES);
  assert.equal(participationCounts.all, 4);
  assert.equal(participationCounts.unw, 1);
  assert.equal(participationCounts.unsc, 1);
  assert.equal(participationCounts.jpc, 1);
  assert.equal(participationCounts.ip, 1);

  const totalCounts = countByCommittee(CERTIFICATES);
  assert.equal(totalCounts.all, 17);
  assert.equal(filterByCommittee(AWARD_CERTIFICATES, 'unw').length, 3);
  assert.equal(filterByCommittee(PARTICIPATION_CERTIFICATES, 'jpc').length, 1);
  assert.equal(filterByCommittee(CERTIFICATES, 'ip').length, 5);
});

test('pass pairs represent all 8 PDF pages (4 front/back pairs)', () => {
  assert.equal(PASS_PAIRS.length * 2, ARCHIVE_PDF_COUNTS.passPages);
  const counts = countByCommittee(PASS_PAIRS);
  assert.equal(counts.all, 4);
  assert.equal(counts.unw, 1);
  assert.equal(counts.unsc, 1);
  assert.equal(counts.jpc, 1);
  assert.equal(counts.ip, 1);
});

test('stepIndex wraps around cleanly in both directions', () => {
  assert.equal(stepIndex(0, -1, 13), 12);
  assert.equal(stepIndex(12, 1, 13), 0);
  assert.equal(stepIndex(3, 1, 13), 4);
  assert.equal(stepIndex(0, 1, 0), 0);
});

test('formatPageLabel formats readable page counters', () => {
  assert.equal(formatPageLabel(1, 13), 'Page 1 of 13');
  assert.equal(formatPageLabel(8, 8), 'Page 8 of 8');
});
