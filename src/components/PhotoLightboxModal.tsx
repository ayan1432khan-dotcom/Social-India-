import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ImageOff, Loader2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { usePersistentMedia } from '../utils/mediaPersistence';

interface PhotoLightboxModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  authorName: string;
  caption: string;
  onClose: () => void;
}

export function PhotoLightboxModal({
  isOpen,
  imageUrl,
  authorName,
  caption,
  onClose,
}: PhotoLightboxModalProps) {
  const { t } = useLanguage();
  const { resolvedSrc, isResolving } = usePersistentMedia(isOpen ? imageUrl : null);
  const [hasImgError, setHasImgError] = useState(false);

  useEffect(() => {
    setHasImgError(false);
  }, [imageUrl, resolvedSrc, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.lightbox.photoOf(authorName)}
      onClick={onClose}
      style={{ zIndex: 10000 }}
      className="fixed inset-0 z-[10000] bg-black/95 text-white flex flex-col justify-between p-4 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-4xl w-full mx-auto flex items-center justify-between gap-3"
      >
        <p className="text-sm font-bold text-white truncate">{authorName}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.lightbox.closePhoto}
          className="min-h-[44px] min-w-[44px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 min-h-0 flex items-center justify-center my-3"
      >
        {isResolving && !resolvedSrc ? (
          <Loader2 className="w-8 h-8 animate-spin text-white/70" />
        ) : resolvedSrc && !hasImgError ? (
          <img
            src={resolvedSrc}
            alt={caption || t.lightbox.photoOf(authorName)}
            referrerPolicy="no-referrer"
            onError={() => setHasImgError(true)}
            className="max-w-full max-h-[78vh] object-contain rounded-lg"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-white/70">
            <ImageOff className="w-8 h-8" />
            <p className="text-sm">{caption || t.lightbox.photoOf(authorName)}</p>
          </div>
        )}
      </div>

      {caption && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-w-2xl w-full mx-auto text-center pb-2"
        >
          <p className="text-sm text-white/90 line-clamp-3">{caption}</p>
        </div>
      )}
    </div>,
    document.body
  );
}
