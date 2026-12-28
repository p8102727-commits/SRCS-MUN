import { useState } from 'react';
import { FileText } from 'lucide-react';

interface ProtectedPreviewProps {
  src: string;
  alt: string;
  aspectClassName?: string;
  objectFitClassName?: string;
  titleFallback: string;
}

export function ProtectedPreview({
  src,
  alt,
  aspectClassName = 'aspect-[1414/1000]',
  objectFitClassName = 'object-contain',
  titleFallback,
}: ProtectedPreviewProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`protected-preview-surface relative w-full overflow-hidden bg-linen ${aspectClassName}`}
      onContextMenu={(event) => event.preventDefault()}
    >
      {failed ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-muted">
          <FileText className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
          <p className="font-serif text-lg text-ink">{titleFallback}</p>
          <p className="text-xs">Preview unavailable</p>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          draggable={false}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full select-none ${objectFitClassName}`}
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10"
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
      />
    </div>
  );
}
