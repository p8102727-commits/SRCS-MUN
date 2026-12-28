import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import {
  UnauthorizedPreviewError,
  getCachedImageUrl,
  loadProtectedImageUrl,
  subscribeCachedImage,
} from '../utils/imagePreloader';

interface EncryptedImageProps {
  apiPath: string;
  sessionToken: string | null;
  alt: string;
  className?: string;
  titleFallback: string;
  objectFitClassName?: string;
  allowFetch?: boolean;
  onAuthExpired?: () => void;
}

/**
 * Displays a preloaded or on-demand view-only document preview from the
 * in-memory cache, honoring sequential stage readiness when `allowFetch` is gated.
 */
export function EncryptedImage({
  apiPath,
  sessionToken,
  alt,
  className = '',
  titleFallback,
  objectFitClassName = 'object-cover',
  allowFetch = true,
  onAuthExpired,
}: EncryptedImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(() =>
    getCachedImageUrl(apiPath),
  );
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const cached = getCachedImageUrl(apiPath);
    if (cached) {
      setObjectUrl(cached);
      setHasError(false);
    }

    const unsubscribe = subscribeCachedImage(apiPath, (nextUrl) => {
      setObjectUrl(nextUrl);
      setHasError(false);
    });

    if (cached || !allowFetch || !sessionToken) {
      return unsubscribe;
    }

    let cancelled = false;
    const controller = new AbortController();
    setHasError(false);

    loadProtectedImageUrl(apiPath, sessionToken, controller.signal)
      .then((url) => {
        if (!cancelled) {
          setObjectUrl(url);
          setHasError(false);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (error instanceof UnauthorizedPreviewError) {
          onAuthExpired?.();
          return;
        }
        setHasError(true);
      });

    return () => {
      cancelled = true;
      controller.abort();
      unsubscribe();
    };
  }, [apiPath, sessionToken, allowFetch, onAuthExpired]);

  if (hasError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
        <FileText className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
        <p className="font-serif text-lg text-ink">{titleFallback}</p>
        <p className="text-xs">Preview unavailable</p>
      </div>
    );
  }

  if (!objectUrl) {
    return <div aria-label={alt} className="h-full w-full bg-linen" />;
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
