import { Download } from 'lucide-react';
import { NOTICE_ASSET } from '../data/munArchive';

interface HeaderProps {
  onNoticeDownload: () => void;
}

export function Header({ onNoticeDownload }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#notice"
          className="inline-flex items-center gap-2.5 font-serif text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 sm:text-2xl"
        >
          <img
            src="/assets/previews/srcs-logo.png"
            alt="Shri Ram Centennial School logo"
            className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
          />
          <span>SRCS MUN 2027</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-muted md:flex"
        >
          <a
            href="#notice"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0"
          >
            Notice
          </a>
          <a
            href="#committees"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0"
          >
            Committees
          </a>
          <a
            href="#passes"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0"
          >
            Passes
          </a>
          <a
            href="#certificates"
            className="underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap shrink-0"
          >
            Certificates
          </a>
        </nav>

        <div className="flex shrink-0 items-center">
          <a
            href={NOTICE_ASSET.downloadSrc}
            download={NOTICE_ASSET.downloadFilename}
            onClick={onNoticeDownload}
            className="inline-flex h-10 items-center gap-2 bg-forest px-4 text-xs font-medium text-ivory transition-colors hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Download Notice
          </a>
        </div>
      </div>
    </header>
  );
}
