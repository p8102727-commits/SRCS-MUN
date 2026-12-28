interface LoadingNoticeProps {
  visible: boolean;
  loadedCount: number;
  totalCount: number;
}

export function LoadingNotice({
  visible,
  loadedCount,
  totalCount,
}: LoadingNoticeProps) {
  const ratio =
    totalCount > 0 ? Math.min(1, Math.max(0.08, loadedCount / totalCount)) : 0.25;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading SRCS MUN 2027 Archive"
      aria-hidden={!visible || undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-paper px-6 transition-opacity duration-150 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <div className="flex w-full max-w-sm flex-col items-center border border-hairline bg-ivory px-6 py-8 text-center shadow-sm">
        <img
          src="/assets/previews/srcs-logo.png"
          alt="Shri Ram Centennial School crest"
          className="h-14 w-14 object-contain"
        />

        <p className="mt-4 text-xs font-medium uppercase tracking-widest text-brass">
          Shri Ram Centennial School, Patna
        </p>

        <h2 className="mt-1.5 font-serif text-2xl font-semibold text-ink">
          SRCS MUN 2027
        </h2>

        <p className="mt-2 text-xs text-muted">
          Preparing notice, committees, passes, and certificates…
        </p>

        <div
          className="mt-5 h-1 w-full overflow-hidden bg-linen"
          aria-hidden="true"
        >
          <div
            className="h-full bg-forest transition-transform duration-200 ease-out"
            style={{
              transform: `scaleX(${ratio})`,
              transformOrigin: 'left center',
            }}
          />
        </div>
      </div>
    </div>
  );
}
