import { FormEvent, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Loader2, Send, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { MediaVisualEdits, ProEditorMediaSlot } from '../types';

export interface DirectProfileMediaDraft {
  url: string;
  file: Blob | File;
  mediaType: 'image' | 'video';
  mediaEdits?: MediaVisualEdits;
}

interface DirectMediaPostPreviewModalProps {
  media: DirectProfileMediaDraft | null;
  onClose: () => void;
  onPublish: (payload: {
    file: Blob | File;
    mediaType: 'image' | 'video';
    caption: string;
    mediaEdits?: MediaVisualEdits;
    posterUrl?: string;
  }) => Promise<void>;
  onOpenProEditor?: (slot: ProEditorMediaSlot) => void;
}

export function DirectMediaPostPreviewModal({
  media,
  onClose,
  onPublish,
  onOpenProEditor,
}: DirectMediaPostPreviewModalProps) {
  const { t } = useLanguage();
  const [caption, setCaption] = useState('');
  const [currentMedia, setCurrentMedia] = useState<DirectProfileMediaDraft | null>(media);
  const [posterUrl, setPosterUrl] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCurrentMedia(media);
    setCaption('');
    setPosterUrl(undefined);
    setError(null);
    setIsSubmitting(false);
  }, [media]);

  useEffect(() => {
    if (!currentMedia) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [currentMedia, isSubmitting, onClose]);

  if (!currentMedia || typeof document === 'undefined') return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onPublish({
        file: currentMedia.file,
        mediaType: currentMedia.mediaType,
        caption: caption.trim(),
        mediaEdits: currentMedia.mediaEdits,
        posterUrl,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t.composer.uploadError);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.composer.sectionLabel}
      style={{ zIndex: 9999 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
    >
      <div
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
            {t.composer.sectionLabel}
          </h3>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={t.common.close}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-[#242429] bg-black">
            {currentMedia.mediaType === 'video' ? (
              <video
                src={currentMedia.url}
                controls
                playsInline
                className="w-full max-h-72 object-contain bg-black"
              />
            ) : (
              <img
                src={currentMedia.url}
                alt={t.composer.previewAlt}
                className="w-full max-h-72 object-contain mx-auto"
              />
            )}

            {onOpenProEditor && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  onOpenProEditor({
                    source: 'profile',
                    mediaUrl: currentMedia.url,
                    mediaFile: currentMedia.file,
                    mediaType: currentMedia.mediaType,
                    caption,
                    mediaEdits: currentMedia.mediaEdits,
                    onApplyEdits: (updated) => {
                      setCurrentMedia((prev) =>
                        prev
                          ? {
                              ...prev,
                              url: updated.mediaUrl,
                              file: updated.mediaFile ?? prev.file,
                              mediaType: updated.mediaType ?? prev.mediaType,
                              mediaEdits: updated.mediaEdits ?? prev.mediaEdits,
                            }
                          : prev
                      );
                      if (updated.caption !== undefined) {
                        setCaption(updated.caption);
                      }
                      if (updated.posterUrl) {
                        setPosterUrl(updated.posterUrl);
                      }
                    },
                  })
                }
                className="absolute top-2.5 right-2.5 min-h-[36px] px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-900 disabled:opacity-50 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF9933]" />
                <span>{t.composer.cropEditBtn}</span>
              </button>
            )}
          </div>

          <input
            type="text"
            value={caption}
            disabled={isSubmitting}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={t.composer.placeholder}
            aria-label={t.composer.ariaLabel}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
          />

          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-800/60 text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] disabled:opacity-50 text-slate-700 dark:text-[#E4E6EB] text-sm font-semibold cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 py-2 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-60 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Send className="w-4 h-4 shrink-0" />
              )}
              <span>{t.composer.postBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
