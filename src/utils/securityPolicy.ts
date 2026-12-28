import type { ArchiveDocumentKind } from '../data/munArchive';

export const SECURITY_LOCK_DURATION_MS = 3000;

export interface ShortcutKeyInput {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/**
 * Only the Official Announcement Notice image may be downloaded.
 */
export function isDownloadAllowed(kind: ArchiveDocumentKind): boolean {
  return kind === 'notice';
}

/**
 * Only the Official Announcement Notice image may be shared.
 */
export function canShareDocument(kind: ArchiveDocumentKind): boolean {
  return kind === 'notice';
}

/**
 * Detects browser-observable screenshot and print-capture shortcuts:
 * - PrintScreen (any modifier)
 * - macOS screenshots: Cmd + Shift + 3 / 4 / 5 / 6
 * - Windows / browser snipping: Cmd + Shift + S, Ctrl + Shift + S
 * - Print dialog capture: Ctrl/Cmd + P
 */
export function isScreenshotShortcut(event: ShortcutKeyInput): boolean {
  const key = event.key.toLowerCase();
  const code = (event.code ?? '').toLowerCase();
  const ctrl = Boolean(event.ctrlKey);
  const meta = Boolean(event.metaKey);
  const shift = Boolean(event.shiftKey);

  if (key === 'printscreen' || code === 'printscreen') {
    return true;
  }

  if (meta && shift && ['3', '4', '5', '6', 's'].includes(key)) {
    return true;
  }

  if (ctrl && shift && key === 's') {
    return true;
  }

  if ((ctrl || meta) && !shift && key === 'p') {
    return true;
  }

  return false;
}

/**
 * Detects browser save-page shortcuts (Ctrl/Cmd + S) so protected documents
 * cannot be exported with Save As.
 */
export function isBlockedSaveShortcut(event: ShortcutKeyInput): boolean {
  const key = event.key.toLowerCase();
  const ctrl = Boolean(event.ctrlKey);
  const meta = Boolean(event.metaKey);
  const shift = Boolean(event.shiftKey);
  return (ctrl || meta) && !shift && key === 's';
}
