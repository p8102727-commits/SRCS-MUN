import { Download } from 'lucide-react';
import { NOTICE_ASSET } from '../data/munArchive';

interface HeaderProps {
  onNoticeDownload: () => void;
}

const NAV_LINKS = [
  { href: '#notice', label: 'Notice' },
  { href: '#committees', label: 'Committees' },
  { href: '#passes', label: 'Passes' },
  { href: '#certificates', label: 'Awards' },
  { href: '#participation', label: 'Participation' },
] as const;

export function Header({ onNoticeDownload }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:gap-8 lg:px-8">
        <a
          href="#notice"
          className="inline-flex min-w-0 items-center gap-2 font-serif text-lg font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 sm:text-xl lg:gap-2.5 lg:text-2xl"
        >
          <img
            src="/assets/previews/srcs-logo.png"
            alt="Shri Ram Centennial School logo"
            className="h-8 w-8 shrink-0 object-contain lg:h-10 lg:w-10"
          />
          <span>SRCS MUN 2027</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-4 text-sm font-medium text-muted md:flex lg:gap-7"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center">
          <a
            href={NOTICE_ASSET.downloadSrc}
            download={NOTICE_ASSET.downloadFilename}
            onClick={onNoticeDownload}
            className="inline-flex h-9 items-center gap-1.5 bg-forest px-3 text-xs font-medium text-ivory transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0 lg:h-10 lg:gap-2 lg:px-4"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Download Notice</span>
            <span className="sm:hidden">Notice</span>
          </a>
        </div>
      </div>

      {/* Compact single-row mobile navigation */}
      <nav
        aria-label="Mobile section navigation"
        className="no-scrollbar flex items-center justify-between gap-1 overflow-x-auto border-t border-hairline/70 px-3 py-2 text-[11px] font-medium text-muted md:hidden"
      >
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="rounded-none px-1.5 py-1 whitespace-nowrap shrink-0 transition-colors hover:text-ink"
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
