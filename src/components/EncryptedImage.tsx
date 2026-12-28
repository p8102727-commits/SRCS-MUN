import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { archiveImageCache } from '../utils/imagePreloader';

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
 * Renders an archive preview image directly from the background-preloaded
 * in-memory cache so no card or pop-up ever shows a loading preview notice.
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
  const [cachedUrl, setCachedUrl] = useState<string | undefined>(() =>
    archiveImageCache.get(apiPath),
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const existing = archiveImageCache.get(apiPath);
    if (existing) {
      setCachedUrl(existing);
      setFailed(false);
      return;
    }

    setCachedUrl(undefined);
    setFailed(false);

    const unsubscribe = archiveImageCache.subscribe(() => {
      const next = archiveImageCache.get(apiPath);
      if (next) {
        setCachedUrl(next);
        setFailed(false);
      }
    });

    if (sessionToken) {
      void archiveImageCache
        .loadOne({ key: apiPath, url: apiPath, requiresAuth: true }, sessionToken)
        .then((result) => {
          if (result) {
            setCachedUrl(result);
            setFailed(false);
          } else if (!archiveImageCache.get(apiPath)) {
            onAuthExpired?.();
          }
        });
    }

    return unsubscribe;
  }, [apiPath, sessionToken, onAuthExpired]);

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
        <FileText className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
        <p className="font-serif text-lg text-ink">{titleFallback}</p>
        <p className="text-xs">Preview unavailable</p>
      </div>
    );
  }

  if (!cachedUrl) {
    return (
      <div
        aria-hidden="true"
        className="h-full w-full bg-linen"
      />
    );
  }

  return (
    <img
      src={cachedUrl}
      alt={alt}
      draggable={false}
      decoding="sync"
      onError={() => setFailed(true)}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      className={`h-full w-full select-none ${objectFitClassName} ${className}`}
    />
  );
}
