import { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';

interface EncryptedImageProps {
  apiPath: string;
  sessionToken: string | null;
  alt: string;
  className?: string;
  titleFallback: string;
  objectFitClassName?: string;
  onAuthExpired?: () => void;
}

/**
 * Fetches a view-only document preview with an active session token,
 * renders it via an in-memory Blob URL, and revokes it on unmount.
 */
export function EncryptedImage({
  apiPath,
  sessionToken,
  alt,
  className = '',
  titleFallback,
  objectFitClassName = 'object-cover',
  onAuthExpired,
}: EncryptedImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (!sessionToken) {
      setStatus('loading');
      setObjectUrl(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    const controller = new AbortController();

    setStatus('loading');

    fetch(apiPath, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 401) {
          onAuthExpired?.();
          throw new Error('Unauthorized preview session');
        }
        if (!response.ok) {
          throw new Error(`Document request failed (${response.status})`);
        }
        return response.blob();
      })
      .then((blob) => {
        if (cancelled) {
          return;
        }
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setObjectUrl(null);
        setStatus('error');
      });

    return () => {
      cancelled = true;
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [apiPath, sessionToken, onAuthExpired]);

  if (status === 'error') {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
        <FileText className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
        <p className="font-serif text-lg text-ink">{titleFallback}</p>
        <p className="text-xs">Preview unavailable</p>
      </div>
    );
  }

  if (status === 'loading' || !objectUrl) {
    return (
      <div
        role="status"
        aria-label={`Loading ${alt}`}
        className="flex h-full w-full flex-col items-center justify-center gap-2 bg-linen p-6 text-center text-muted"
      >
        <Loader2 className="h-5 w-5 animate-spin text-forest" aria-hidden="true" />
        <span className="text-xs">Loading preview…</span>
      </div>
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      draggable={false}
      decoding="async"
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      className={`h-full w-full select-none ${objectFitClassName} ${className}`}
    />
  );
}
