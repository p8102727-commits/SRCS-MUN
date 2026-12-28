import { EncryptedImage } from './EncryptedImage';

interface ProtectedPreviewProps {
  apiPath: string;
  sessionToken: string | null;
  alt: string;
  aspectClassName?: string;
  objectFitClassName?: string;
  titleFallback: string;
  allowFetch?: boolean;
  onAuthExpired?: () => void;
}

export function ProtectedPreview({
  apiPath,
  sessionToken,
  alt,
  aspectClassName = 'aspect-[1414/1000]',
  objectFitClassName = 'object-contain',
  titleFallback,
  allowFetch = true,
  onAuthExpired,
}: ProtectedPreviewProps) {
  return (
    <div
      className={`protected-preview-surface relative w-full overflow-hidden bg-linen ${aspectClassName}`}
      onContextMenu={(event) => event.preventDefault()}
      onCopy={(event) => event.preventDefault()}
    >
      <EncryptedImage
        apiPath={apiPath}
        sessionToken={sessionToken}
        alt={alt}
        objectFitClassName={objectFitClassName}
        titleFallback={titleFallback}
        allowFetch={allowFetch}
        onAuthExpired={onAuthExpired}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10"
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
      />
    </div>
  );
}
