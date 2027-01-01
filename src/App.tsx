import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Expand, Share2 } from 'lucide-react';
import {
  CERTIFICATES,
  COMMITTEES,
  NOTICE_ASSET,
  PASS_PAIRS,
  type CertificateItem,
  type CommitteeId,
  type CommitteeInfo,
  type PassPair,
} from './data/munArchive';
import { stepIndex } from './utils/archiveFilter';
import { Header } from './components/Header';
import { CommitteesSection } from './components/CommitteesSection';
import { PassesSection, type PassFace } from './components/PassesSection';
import { CertificatesSection } from './components/CertificatesSection';
import { ParticipationCertificatesSection } from './components/ParticipationCertificatesSection';
import {
  DocumentLightbox,
  type LightboxView,
} from './components/DocumentLightbox';
import { PenguinSecurityOverlay } from './components/PenguinSecurityOverlay';
import { LoadingNotice } from './components/LoadingNotice';
import {
  INITIAL_LOAD_BUDGET_MS,
  MINIMUM_NOTICE_MS,
  collectPreloadTargets,
  preloadImagesSequential,
  type LoadStage,
} from './utils/imagePreloader';

type ModalState =
  | { mode: 'notice' }
  | { mode: 'committee'; committeeId: CommitteeId; certificateIndex: number }
  | null;

interface SessionPayload {
  token: string;
  expiresAt: number;
}

export default function App() {
  const preloadTargets = useMemo(() => collectPreloadTargets(), []);
  const totalAssetCount =
    preloadTargets.noticeUrls.length +
    preloadTargets.passPaths.length +
    preloadTargets.certificatePaths.length;

  const [modal, setModal] = useState<ModalState>(null);
  const [noticeStatus, setNoticeStatus] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [loadStage, setLoadStage] = useState<LoadStage>('notice');
  const [loadingNoticeVisible, setLoadingNoticeVisible] = useState(true);
  const [loadedAssetCount, setLoadedAssetCount] = useState(0);
  const [noticeRetryCount, setNoticeRetryCount] = useState(0);
  const [securityActive, setSecurityActive] = useState(false);
  const [securityReason, setSecurityReason] = useState('Screenshot detected');
  const [securityCount, setSecurityCount] = useState(0);
  const refreshTimerRef = useRef<number | null>(null);
  const initialPreloadStartedRef = useRef(false);

  const requestSession = useCallback(async (attempt = 0): Promise<string | null> => {
    try {
      const response = await fetch('/api/session', {
        method: 'POST',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        if (attempt < 2) {
          await new Promise((resolve) =>
            window.setTimeout(resolve, 250 * (attempt + 1)),
          );
          return requestSession(attempt + 1);
        }
        return null;
      }
      const data = (await response.json()) as SessionPayload;
      if (typeof data.token !== 'string' || typeof data.expiresAt !== 'number') {
        return null;
      }
      setSessionToken(data.token);

      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
      const msUntilRefresh = Math.max(30_000, data.expiresAt - Date.now() - 120_000);
      refreshTimerRef.current = window.setTimeout(() => {
        void requestSession();
      }, msUntilRefresh);

      return data.token;
    } catch {
      if (attempt < 2) {
        await new Promise((resolve) =>
          window.setTimeout(resolve, 250 * (attempt + 1)),
        );
        return requestSession(attempt + 1);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const hardStopTimer = window.setTimeout(() => {
      if (active) {
        setLoadingNoticeVisible(false);
      }
    }, INITIAL_LOAD_BUDGET_MS);

    if (!initialPreloadStartedRef.current) {
      initialPreloadStartedRef.current = true;
      const startedAt = performance.now();

      void (async () => {
        await preloadImagesSequential({
          noticeUrls: preloadTargets.noticeUrls,
          passPaths: preloadTargets.passPaths,
          certificatePaths: preloadTargets.certificatePaths,
          acquireSessionToken: () => requestSession(),
          budgetMs: INITIAL_LOAD_BUDGET_MS,
          onStageChange: (stage) => {
            if (active) {
              setLoadStage(stage);
            }
          },
          onProgress: (progress) => {
            if (active) {
              setLoadedAssetCount(progress.loaded);
            }
          },
        });

        const elapsed = performance.now() - startedAt;
        if (elapsed < MINIMUM_NOTICE_MS) {
          await new Promise((resolve) =>
            window.setTimeout(resolve, MINIMUM_NOTICE_MS - elapsed),
          );
        }
        if (active) {
          setLoadingNoticeVisible(false);
        }
      })();
    }

    return () => {
      active = false;
      window.clearTimeout(hardStopTimer);
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
      }
    };
  }, [preloadTargets, requestSession]);

  const handleNoticeDownload = useCallback(() => {
    setNoticeStatus(
      `Announcement notice download started (${NOTICE_ASSET.downloadFilename})`,
    );
  }, []);

  const handleNoticeShare = useCallback(async () => {
    try {
      const response = await fetch(NOTICE_ASSET.downloadSrc, {
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error('Notice download unavailable');
      }
      const blob = await response.blob();
      const file = new File([blob], NOTICE_ASSET.downloadFilename, {
        type: 'image/png',
      });

      if (
        typeof navigator.share === 'function' &&
        (typeof navigator.canShare !== 'function' ||
          navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          title: 'SRCS MUN 2027 — Official Announcement Notice',
          text: 'Shri Ram Centennial School, Patna — Model United Nations 2027 official announcement notice.',
          files: [file],
        });
        setNoticeStatus('Announcement notice shared.');
        return;
      }

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = NOTICE_ASSET.downloadFilename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNoticeStatus(
        'Direct sharing is unavailable on this browser — notice downloaded instead.',
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setNoticeStatus('Could not share notice right now. Please use the download button.');
    }
  }, []);

  const handleSecurityTrigger = useCallback((reason: string) => {
    setSecurityReason(reason);
    setSecurityActive(true);
    setSecurityCount((count) => count + 1);
  }, []);

  const handleSecurityRestore = useCallback(() => {
    setSecurityActive(false);
  }, []);

  const handleOpenCommittee = useCallback((committee: CommitteeInfo) => {
    setModal({
      mode: 'committee',
      committeeId: committee.id,
      certificateIndex: 0,
    });
  }, []);

  const handleOpenPass = useCallback((pass: PassPair, _face: PassFace) => {
    setModal({
      mode: 'committee',
      committeeId: pass.committeeId,
      certificateIndex: 0,
    });
  }, []);

  const handleOpenCertificate = useCallback((certificate: CertificateItem) => {
    const committeeCerts = CERTIFICATES.filter(
      (item) => item.committeeId === certificate.committeeId,
    );
    const idx = Math.max(
      0,
      committeeCerts.findIndex((item) => item.id === certificate.id),
    );
    setModal({
      mode: 'committee',
      committeeId: certificate.committeeId,
      certificateIndex: idx,
    });
  }, []);

  const handleStepCertificate = useCallback((delta: number) => {
    setModal((prev) => {
      if (!prev || prev.mode !== 'committee') {
        return prev;
      }
      const committeeCerts = CERTIFICATES.filter(
        (item) => item.committeeId === prev.committeeId,
      );
      return {
        ...prev,
        certificateIndex: stepIndex(
          prev.certificateIndex,
          delta,
          committeeCerts.length,
        ),
      };
    });
  }, []);

  const activeLightboxView = useMemo<LightboxView>(() => {
    if (!modal) {
      return null;
    }
    if (modal.mode === 'notice') {
      return { kind: 'notice', notice: NOTICE_ASSET };
    }
    const committee = COMMITTEES.find((item) => item.id === modal.committeeId);
    const pass = PASS_PAIRS.find((item) => item.committeeId === modal.committeeId);
    const certificates = CERTIFICATES.filter(
      (item) => item.committeeId === modal.committeeId,
    );
    if (!committee || !pass || certificates.length === 0) {
      return null;
    }
    return {
      kind: 'committee',
      committee,
      certificates,
      certificateIndex: modal.certificateIndex,
      pass,
    };
  }, [modal]);

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div
        className={`security-blur-target ${
          securityActive ? 'is-security-blurred' : ''
        }`}
        aria-hidden={securityActive || undefined}
      >
        <Header onNoticeDownload={handleNoticeDownload} />

        <main>
          <section
            id="notice"
            aria-labelledby="hero-heading"
            className="py-10 sm:py-16 lg:py-20"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
              <div className="lg:col-span-7">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/previews/srcs-logo.png"
                    alt="Shri Ram Centennial School crest"
                    className="h-11 w-11 shrink-0 object-contain sm:h-14 sm:w-14"
                  />
                  <p className="text-[11px] font-medium uppercase tracking-widest text-brass sm:text-xs">
                    Shri Ram Centennial School, Patna · CBSE Affiliated
                  </p>
                </div>

                <h1
                  id="hero-heading"
                  className="mt-4 font-serif text-[clamp(2.2rem,4.8vw,4.25rem)] font-semibold leading-[1.06] tracking-tight text-ink [text-wrap:balance]"
                >
                  Model United Nations 2027 Document Archive
                </h1>

                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:mt-6 sm:text-[1.05rem]">
                  Official archive for the SRCS MUN 2027 announcement notice,
                  delegate and press passes, 13 award certificates, and 4
                  participation certificates. Passes and certificates are
                  preview-only; only the announcement notice image can be
                  downloaded or shared for WhatsApp.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-hairline py-4 text-sm text-ink sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
                  <span className="font-medium">January 2027</span>
                  <span
                    className="hidden text-muted sm:inline"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span>Class 7 &amp; Above</span>
                  <span
                    className="hidden text-muted sm:inline"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span className="tabular-nums">₹500 per student</span>
                  <span
                    className="hidden text-muted sm:inline"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span>No prior experience needed</span>
                </div>

                <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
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
                    onClick={() => void handleNoticeShare()}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 border border-hairline bg-ivory px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0 sm:w-auto"
                  >
                    <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Share notice
                  </button>

                  <button
                    type="button"
                    onClick={() => setModal({ mode: 'notice' })}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 border border-hairline bg-ivory px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0 sm:w-auto"
                  >
                    <Expand className="h-4 w-4 shrink-0" aria-hidden="true" />
                    View full notice
                  </button>
                </div>

                {noticeStatus && (
                  <p
                    role="status"
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-forest"
                  >
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {noticeStatus}
                  </p>
                )}

                <dl className="mt-9 grid grid-cols-2 gap-4 border-t border-hairline pt-6 sm:mt-10 sm:grid-cols-4 sm:gap-6">
                  <div>
                    <dt className="text-[11px] text-muted sm:text-xs">
                      Announcement Notice
                    </dt>
                    <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                      1 Image
                    </dd>
                    <dd className="text-[11px] text-forest sm:text-xs">
                      Downloadable
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted sm:text-xs">
                      Delegate &amp; Press Passes
                    </dt>
                    <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                      8 Pages
                    </dd>
                    <dd className="text-[11px] text-muted sm:text-xs">
                      View only
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted sm:text-xs">
                      Award Certificates
                    </dt>
                    <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                      13 Pages
                    </dd>
                    <dd className="text-[11px] text-muted sm:text-xs">
                      View only
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted sm:text-xs">
                      Participation Certificates
                    </dt>
                    <dd className="mt-1 font-serif text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                      4 Pages
                    </dd>
                    <dd className="text-[11px] text-muted sm:text-xs">
                      View only
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-5">
                <figure className="border border-hairline bg-ivory p-3 shadow-sm sm:p-4">
                  <button
                    type="button"
                    onClick={() => setModal({ mode: 'notice' })}
                    aria-label="Open full-size preview of the SRCS MUN 2027 announcement notice"
                    className="block w-full overflow-hidden border border-hairline transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                  >
                    <img
                      src={
                        noticeRetryCount > 0
                          ? `${NOTICE_ASSET.previewSrc}?retry=${noticeRetryCount}`
                          : NOTICE_ASSET.previewSrc
                      }
                      alt="Shri Ram Centennial School Patna Model United Nations January 2027 Announcement Notice"
                      referrerPolicy="no-referrer"
                      decoding="async"
                      onError={() => {
                        if (noticeRetryCount < 2) {
                          window.setTimeout(() => {
                            setNoticeRetryCount((c) => c + 1);
                          }, 400);
                        }
                      }}
                      className="h-auto w-full object-contain"
                    />
                  </button>
                  <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>{NOTICE_ASSET.title}</span>
                    <span className="tabular-nums">
                      {NOTICE_ASSET.fileType} · {NOTICE_ASSET.dimensions}
                    </span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </section>

          <CommitteesSection onOpenCommittee={handleOpenCommittee} />
          <PassesSection
            sessionToken={sessionToken}
            passesReady={loadStage === 'complete'}
            onAuthExpired={() => void requestSession()}
            onOpenPass={handleOpenPass}
          />
          <CertificatesSection
            sessionToken={sessionToken}
            certificatesReady={loadStage === 'complete'}
            onAuthExpired={() => void requestSession()}
            onOpenCertificate={handleOpenCertificate}
          />
          <ParticipationCertificatesSection
            sessionToken={sessionToken}
            certificatesReady={loadStage === 'complete'}
            onAuthExpired={() => void requestSession()}
            onOpenCertificate={handleOpenCertificate}
          />
        </main>

        <footer className="border-t border-hairline bg-paper py-12">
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
          view={activeLightboxView}
          sessionToken={sessionToken}
          onAuthExpired={() => void requestSession()}
          onClose={() => setModal(null)}
          onStepCertificate={handleStepCertificate}
          onNoticeDownload={handleNoticeDownload}
          onNoticeShare={() => void handleNoticeShare()}
        />
      </div>

      <PenguinSecurityOverlay
        active={securityActive}
        triggerCount={securityCount}
        reason={securityReason}
        onTrigger={handleSecurityTrigger}
        onRestore={handleSecurityRestore}
      />

      <LoadingNotice
        visible={loadingNoticeVisible}
        stage={loadStage}
        loadedCount={loadedAssetCount}
        totalCount={totalAssetCount}
      />
    </div>
  );
}
