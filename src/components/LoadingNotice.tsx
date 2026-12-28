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
  if (!visible) {
    return null;
  }

  const ratio =
    totalCount > 0 ? Math.min(1, Math.max(0.12, loadedCount / totalCount)) : 0.25;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Preparing SRCS MUN 2027 Document Archive"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-paper/95 px-6 backdrop-blur-xs"
    >
      <div className="flex w-full max-w-md flex-col items-center border border-hairline bg-ivory px-7 py-9 text-center shadow-xl">
        <img
          src="/assets/previews/srcs-logo.png"
          alt="Shri Ram Centennial School crest"
          className="h-14 w-14 object-contain"
        />

        <p className="mt-4 text-[11px] font-medium uppercase tracking-widest text-brass">
          Shri Ram Centennial School, Patna
        </p>

        <h2 className="mt-1.5 font-serif text-2xl font-semibold text-ink sm:text-[1.75rem]">
          Preparing Document Archive
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
          Loading official notice, delegate passes, and award certificates…
        </p>

        <div
          className="mt-6 h-1.5 w-full overflow-hidden bg-linen"
          aria-hidden="true"
        >
          <div
            className="h-full bg-forest transition-transform duration-300 ease-out"
            style={{
              transformOrigin: 'left center',
              transform: `scaleX(${ratio.toFixed(3)})`,
            }}
          />
        </div>

        <p className="mt-2.5 text-[11px] text-muted tabular-nums">
          {loadedCount} / {totalCount} items ready
        </p>
      </div>
    </div>
  );
}
