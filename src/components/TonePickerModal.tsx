import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Music, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ToneId } from '../types';
import { TONE_LIBRARY, playTone } from '../utils/soundEngine';

interface TonePickerModalProps {
  isOpen: boolean;
  title: string;
  initialTone: ToneId;
  previewIntensity: 'press' | 'notification';
  onClose: () => void;
  onSaveTone: (tone: ToneId) => void;
}

export function TonePickerModal({
  isOpen,
  title,
  initialTone,
  previewIntensity,
  onClose,
  onSaveTone,
}: TonePickerModalProps) {
  const { language, t } = useLanguage();
  const [selectedTone, setSelectedTone] = useState<ToneId>(initialTone);
  const soundT = t.profile.soundSettings;

  const useHindiLabels =
    language === 'hi' ||
    language === 'bho' ||
    language === 'mai' ||
    language === 'mag' ||
    language === 'sa';

  useEffect(() => {
    if (isOpen) {
      setSelectedTone(initialTone);
    }
  }, [isOpen, initialTone]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
      style={{ zIndex: 9999 }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-theme-tint flex items-center justify-center shrink-0">
              <Music className="w-4 h-4 text-theme-accent" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                {title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                {soundT.toneModalHint}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 space-y-2 overflow-y-auto overscroll-contain">
          {TONE_LIBRARY.map((preset) => {
            const isSelected = selectedTone === preset.id;
            const isSilent = preset.id === 'none';
            const displayName = useHindiLabels ? preset.nameHi : preset.nameEn;
            const displayDesc = useHindiLabels ? preset.descHi : preset.descEn;

            return (
              <button
                key={preset.id}
                type="button"
                data-skip-press-tone="true"
                onClick={() => {
                  setSelectedTone(preset.id);
                  playTone(preset.id, previewIntensity);
                }}
                aria-pressed={isSelected}
                className={`w-full px-3.5 py-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-theme-tint border-theme-soft shadow-xs'
                    : 'bg-slate-50 dark:bg-[#1B1B1F] border-slate-200/80 dark:border-[#242429] hover:bg-slate-100 dark:hover:bg-[#2A2A30]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'btn-royal-glow'
                        : 'bg-white dark:bg-[#111113] text-slate-500 dark:text-[#B0B3B8] border border-slate-200 dark:border-[#242429]'
                    }`}
                  >
                    {isSilent ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                      {displayDesc}
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <span className="w-6 h-6 rounded-full bg-theme-accent text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-3 border-t border-slate-100 dark:border-[#242429] flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-[#0D0D10]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-[#1B1B1F] hover:bg-slate-300/80 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            data-skip-press-tone="true"
            onClick={() => {
              onSaveTone(selectedTone);
              onClose();
            }}
            className="min-h-[40px] px-5 py-2 rounded-xl btn-royal-glow text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{soundT.setToneBtn}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
