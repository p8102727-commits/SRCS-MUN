import { useCallback, useMemo, useState } from 'react';
import { Check, Download, Expand } from 'lucide-react';
import {
  ARCHIVE_PDF_COUNTS,
  CERTIFICATES,
  NOTICE_ASSET,
  PASS_PAIRS,
  type CertificateItem,
  type PassPair,
} from './data/munArchive';
import { formatPageLabel, stepIndex } from './utils/archiveFilter';
import { Header } from './components/Header';
import { CommitteesSection } from './components/CommitteesSection';
import { PassesSection, type PassFace } from './components/PassesSection';
import { CertificatesSection } from './components/CertificatesSection';
import {
  DocumentLightbox,
  type LightboxEntry,
} from './components/DocumentLightbox';

type LightboxState =
  | { mode: 'notice' }
  | { mode: 'passes'; index: number }
  | { mode: 'certificates'; index: number }
  | null;

export default function App() {
  const [lightbox, setLightbox] = useState<LightboxState>(null);
  const [downloadedNotice, setDownloadedNotice] = useState(false);

  const handleNoticeDownload = useCallback(() => {
    setDownloadedNotice(true);
  }, []);

  const noticeEntries = useMemo<LightboxEntry[]>(
    () => [
      {
        kind: 'notice',
        title: NOTICE_ASSET.title,
        subtitle: NOTICE_ASSET.subtitle,
        previewSrc: NOTICE_ASSET.previewSrc,
        alt: 'Shri Ram Centennial School Patna Model United Nations January 2027 announcement notice',
        meta: `${NOTICE_ASSET.fileType} · ${NOTICE_ASSET.dimensions}`,
        downloadSrc: NOTICE_ASSET.downloadSrc,
        downloadFilename: NOTICE_ASSET.downloadFilename,
      },
    ],
    [],
  );

  const passEntries = useMemo<LightboxEntry[]>(() => {
    const items: LightboxEntry[] = [];
    for (const pass of PASS_PAIRS) {
      items.push({
        kind: 'pass',
        title: `${pass.title} — Front`,
        subtitle: `${pass.passType} · ${pass.strength}`,
        previewSrc: pass.frontSrc,
        alt: pass.frontAlt,
        meta: formatPageLabel(pass.frontPageNumber, ARCHIVE_PDF_COUNTS.passPages),
      });
      items.push({
        kind: 'pass',
        title: `${pass.title} — Credentials`,
        subtitle: `${pass.passType} · ${pass.strength}`,
        previewSrc: pass.backSrc,
        alt: pass.backAlt,
        meta: formatPageLabel(pass.backPageNumber, ARCHIVE_PDF_COUNTS.passPages),
      });
    }
    return items;
  }, []);

  const certificateEntries = useMemo<LightboxEntry[]>(
    () =>
      CERTIFICATES.map((cert) => ({
        kind: 'certificate',
        title: cert.award,
        subtitle: cert.committeeName,
        previewSrc: cert.previewSrc,
        alt: cert.alt,
        meta: formatPageLabel(
          cert.pageNumber,
          ARCHIVE_PDF_COUNTS.certificatePages,
        ),
      })),
    [],
  );

  const handleOpenPass = useCallback((pass: PassPair, face: PassFace) => {
    const pageNumber =
      face === 'front' ? pass.frontPageNumber : pass.backPageNumber;
    setLightbox({ mode: 'passes', index: pageNumber - 1 });
  }, []);

  const handleOpenCertificate = useCallback((certificate: CertificateItem) => {
    setLightbox({ mode: 'certificates', index: certificate.pageNumber - 1 });
  }, []);

  const activeEntries =
    lightbox?.mode === 'notice'
      ? noticeEntries
      : lightbox?.mode === 'passes'
        ? passEntries
        : lightbox?.mode === 'certificates'
          ? certificateEntries
          : [];

  const activeIndex =
    lightbox === null ? null : lightbox.mode === 'notice' ? 0 : lightbox.index;

  const handleNavigate = useCallback((delta: number) => {
    setLightbox((prev) => {
      if (!prev || prev.mode === 'notice') {
        return prev;
      }
      const length =
        prev.mode === 'passes' ? passEntries.length : certificateEntries.length;
      return { ...prev, index: stepIndex(prev.index, delta, length) };
    });
  }, [passEntries.length, certificateEntries.length]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Header onNoticeDownload={handleNoticeDownload} />

      <main>
        <section
          id="notice"
          aria-labelledby="hero-heading"
          className="py-12 sm:py-16 lg:py-20"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/previews/srcs-logo.png"
                  alt="Shri Ram Centennial School crest"
                  className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
                />
                <p className="text-xs font-medium uppercase tracking-widest text-brass">
                  Shri Ram Centennial School, Patna · CBSE Affiliated
                </p>
              </div>

              <h1
                id="hero-heading"
                className="mt-4 font-serif text-[clamp(2.5rem,4.8vw,4.25rem)] font-semibold leading-[1.06] tracking-tight text-ink [text-wrap:balance]"
              >
                Model United Nations 2027 Document Archive
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-[1.05rem]">
                Placeholder archive for the official SRCS MUN 2027 announcement
                notice, delegate and press passes, and all 13 committee award
                certificates. Passes and certificates are preview-only; only the
                announcement notice image is available to download for WhatsApp.
              </p>

              <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-hairline py-4 text-sm text-ink sm:flex sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
                <span className="font-medium">January 2027</span>
                <span className="hidden text-muted sm:inline" aria-hidden="true">
                  ·
                </span>
                <span>Class 7 &amp; Above</span>
                <span className="hidden text-muted sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">₹500 per student</span>
                <span className="hidden text-muted sm:inline" aria-hidden="true">
                  ·
                </span>
                <span>No prior experience needed</span>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href={NOTICE_ASSET.downloadSrc}
                  download={NOTICE_ASSET.downloadFilename}
                  onClick={handleNoticeDownload}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 bg-forest px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:w-auto"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Download notice to send on WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => setLightbox({ mode: 'notice' })}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 border border-hairline bg-ivory px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0 sm:w-auto"
                >
                  <Expand className="h-4 w-4 shrink-0" aria-hidden="true" />
                  View full notice
                </button>
              </div>

              {downloadedNotice && (
                <p
                  role="status"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest"
                >
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Announcement notice download started ({NOTICE_ASSET.downloadFilename})
                </p>
              )}

              <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-hairline pt-6">
                <div>
                  <dt className="text-xs text-muted">Announcement Notice</dt>
                  <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                    1 Image
                  </dd>
                  <dd className="text-xs text-forest">Downloadable</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Delegate &amp; Press Passes</dt>
                  <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                    8 Pages
                  </dd>
                  <dd className="text-xs text-muted">Preview only</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Award Certificates</dt>
                  <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                    13 Pages
                  </dd>
                  <dd className="text-xs text-muted">Preview only</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-5">
              <figure className="border border-hairline bg-ivory p-3 shadow-sm sm:p-4">
                <button
                  type="button"
                  onClick={() => setLightbox({ mode: 'notice' })}
                  aria-label="Open full-size preview of the SRCS MUN 2027 announcement notice"
                  className="block w-full overflow-hidden border border-hairline transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <img
                    src={NOTICE_ASSET.previewSrc}
                    alt="Shri Ram Centennial School Patna Model United Nations January 2027 Announcement Notice"
                    referrerPolicy="no-referrer"
                    className="h-auto w-full object-contain"
                  />
                </button>
                <figcaption className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
                  <span>{NOTICE_ASSET.title}</span>
                  <span className="tabular-nums">
                    {NOTICE_ASSET.fileType} · {NOTICE_ASSET.dimensions}
                  </span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <CommitteesSection />
        <PassesSection onOpenPass={handleOpenPass} />
        <CertificatesSection onOpenCertificate={handleOpenCertificate} />
      </main>

      <footer className="border-t border-hairline bg-ivory py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="flex items-start gap-3">
            <img
              src="/assets/previews/srcs-logo.png"
              alt="Shri Ram Centennial School logo"
              className="h-11 w-11 shrink-0 object-contain"
            />
            <div>
              <p className="font-serif text-xl font-semibold text-ink">
                Shri Ram Centennial School, Patna
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Bhogipur, Near Sahpur, Jaganpura, Patna, Bihar – 804453
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-muted">
              Queries &amp; Contact
            </p>
            <p className="mt-2 text-sm text-ink">
              SRCS MUN Team ·{' '}
              <a
                href="mailto:srcsmun@gmail.com"
                className="underline decoration-hairline underline-offset-4 transition-colors hover:text-forest hover:decoration-forest"
              >
                srcsmun@gmail.com
              </a>
            </p>
            <p className="mt-1 text-sm text-muted">
              www.srcspatna.com · info@srcspatna.com
            </p>
          </div>

          <div className="md:text-right">
            <p className="text-xs font-medium uppercase tracking-widest text-muted">
              Organising Team
            </p>
            <p className="mt-2 text-sm text-ink">
              Made by Shourya Shree and Team
            </p>
            <p className="mt-1 text-xs text-muted">
              Dates and registration details will be shared soon.
            </p>
          </div>
        </div>
      </footer>

      <DocumentLightbox
        entries={activeEntries}
        activeIndex={activeIndex}
        onClose={() => setLightbox(null)}
        onNavigate={handleNavigate}
        onNoticeDownload={handleNoticeDownload}
      />
    </div>
  );
}
