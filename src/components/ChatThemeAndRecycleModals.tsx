import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Film,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Palette,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CHAT_THEME_PRESETS, getChatThemePreset } from '../data/chatThemes';
import { useLanguage } from '../i18n/LanguageContext';
import {
  ChatRoomThemeConfig,
  ChatThemePresetId,
  RecycleBinMessageItem,
} from '../types';
import { usePersistentMedia } from '../utils/mediaPersistence';
import { formatLiveMessageTime } from '../utils/timeFormat';

// === START: CHAT ===
type RecycleBinTab = 'chat' | 'photo' | 'video';

function formatShortDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '0:00';
  const rounded = Math.max(0, Math.round(sec));
  const mins = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

interface RecyclePhotoThumbProps {
  src?: string;
  localMediaId?: string;
  alt: string;
}

function RecyclePhotoThumb({ src, localMediaId, alt }: RecyclePhotoThumbProps) {
  const { resolvedSrc } = usePersistentMedia(src, localMediaId);
  if (!resolvedSrc) {
    return (
      <div className="w-full h-full bg-slate-200 dark:bg-[#242429] flex items-center justify-center text-slate-400">
        <ImageIcon className="w-6 h-6" />
      </div>
    );
  }
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className="w-full h-full object-cover"
      loading="lazy"
    />
  );
}

interface RecycleVideoThumbProps {
  src?: string;
  localMediaId?: string;
  posterUrl?: string;
  durationSec?: number;
}

function RecycleVideoThumb({
  src,
  localMediaId,
  posterUrl,
  durationSec,
}: RecycleVideoThumbProps) {
  const { resolvedSrc, posterSrc } = usePersistentMedia(src, localMediaId, posterUrl);
  const [detectedDuration, setDetectedDuration] = useState<number | undefined>(durationSec);

  const badgeText =
    detectedDuration && detectedDuration > 0
      ? formatShortDuration(detectedDuration)
      : 'Video';

  return (
    <div className="relative w-full h-full bg-slate-900 flex items-center justify-center overflow-hidden">
      {posterSrc ? (
        <img
          src={posterSrc}
          alt="Video thumbnail"
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : resolvedSrc ? (
        <video
          src={resolvedSrc}
          muted
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDetectedDuration(d);
            }
          }}
          className="w-full h-full object-cover"
        />
      ) : (
        <Film className="w-6 h-6 text-white/50" />
      )}
      {resolvedSrc && posterSrc && !detectedDuration && (
        <video
          src={resolvedSrc}
          preload="metadata"
          className="hidden"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDetectedDuration(d);
            }
          }}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-black/25 flex items-center justify-center">
        <span className="w-8 h-8 rounded-full bg-black/55 border border-white/30 text-white flex items-center justify-center">
          <Play className="w-3.5 h-3.5 fill-current translate-x-[1px]" />
        </span>
      </div>
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 border border-white/15 text-white text-[10px] font-bold tabular-nums">
        {badgeText}
      </span>
    </div>
  );
}

interface ChatThemePickerModalProps {
  isOpen: boolean;
  contactName: string;
  currentTheme: ChatRoomThemeConfig;
  isAppDark: boolean;
  onSelectPreset: (presetId: Exclude<ChatThemePresetId, 'custom_photo'>) => void;
  onSelectCustomPhoto: (file: File) => Promise<void>;
  onChangeDimness: (dim: number) => void;
  onRemoveCustomPhoto: () => void;
  onClose: () => void;
}

export function ChatThemePickerModal({
  isOpen,
  contactName,
  currentTheme,
  isAppDark,
  onSelectPreset,
  onSelectCustomPhoto,
  onChangeDimness,
  onRemoveCustomPhoto,
  onClose,
}: ChatThemePickerModalProps) {
  const { language, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);

  const activePreset = getChatThemePreset(currentTheme.presetId);
  const isCustomPhoto = currentTheme.presetId === 'custom_photo';
  const dimValue = currentTheme.wallpaperDim ?? 0.35;

  const { resolvedSrc: resolvedWallpaper } = usePersistentMedia(
    isCustomPhoto ? currentTheme.customWallpaperUrl : null,
    isCustomPhoto ? currentTheme.customWallpaperIdbId : undefined
  );

  if (!isOpen || typeof document === 'undefined') return null;

  const handleGalleryFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProcessingPhoto(true);
    try {
      await onSelectCustomPhoto(file);
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const previewWallpaperBg =
    currentTheme.presetId === 'default'
      ? isAppDark
        ? '#09090B'
        : '#F1F5F9'
      : isAppDark
      ? activePreset.wallpaperDark
      : activePreset.wallpaperLight;

  const previewSentBg = isCustomPhoto ? '#1877F2' : activePreset.sentBubbleBg;
  const previewDarkText =
    activePreset.isDarkSurface ||
    (isCustomPhoto && Boolean(resolvedWallpaper) && dimValue >= 0.25) ||
    isAppDark;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-theme-modal-title"
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1877F2] via-violet-500 to-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3
                id="chat-theme-modal-title"
                className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate"
              >
                {t.chat.themeModalTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                {t.chat.themeModalSub(contactName)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* Live Mini Preview */}
          <div
            className="relative rounded-2xl border border-slate-200/80 dark:border-[#242429] p-3.5 overflow-hidden space-y-2.5 min-h-[124px] flex flex-col justify-center"
            style={
              isCustomPhoto && resolvedWallpaper
                ? undefined
                : { background: previewWallpaperBg }
            }
          >
            {isCustomPhoto && resolvedWallpaper && (
              <>
                <img
                  src={resolvedWallpaper}
                  alt="Custom chat wallpaper preview"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundColor: `rgba(10, 12, 18, ${dimValue})` }}
                />
              </>
            )}

            <div className="relative z-10 flex justify-start">
              <div
                className={`max-w-[78%] rounded-2xl rounded-bl-sm px-3 py-2 text-xs shadow-xs ${
                  previewDarkText
                    ? 'bg-[#1F222A]/90 text-white border border-white/15'
                    : 'bg-white text-slate-800 border border-slate-200/80'
                }`}
              >
                {t.chat.themePreviewReceived}
              </div>
            </div>
            <div className="relative z-10 flex justify-end">
              <div
                className="max-w-[78%] rounded-2xl rounded-br-sm px-3 py-2 text-xs font-medium text-white shadow-sm"
                style={{ background: previewSentBg }}
              >
                {t.chat.themePreviewSent}
              </div>
            </div>
          </div>

          {/* Custom Gallery Wallpaper Section */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#17171B] border border-slate-200/80 dark:border-[#242429] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                disabled={isProcessingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>
                  {isCustomPhoto && resolvedWallpaper
                    ? t.chat.changeWallpaperBtn
                    : t.chat.customWallpaperBtn}
                </span>
              </button>

              {isCustomPhoto && (
                <button
                  type="button"
                  onClick={onRemoveCustomPhoto}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.chat.removeWallpaperBtn}</span>
                </button>
              )}
            </div>

            {isCustomPhoto && resolvedWallpaper && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-[#E4E6EB]">
                  <span className="inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span>{t.chat.wallpaperDimLabel}</span>
                  </span>
                  <span className="tabular-nums text-[#1877F2] dark:text-[#60A5FA]">
                    {Math.round(dimValue * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  step={5}
                  value={Math.round(dimValue * 100)}
                  onChange={(e) => onChangeDimness(Number(e.target.value) / 100)}
                  aria-label={t.chat.wallpaperDimLabel}
                  className="w-full accent-[#1877F2] cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Curated Premium Themes Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#B0B3B8]">
                {t.chat.themePresetsTitle}
              </h4>
              {currentTheme.presetId !== 'default' && (
                <button
                  type="button"
                  onClick={() => onSelectPreset('default')}
                  className="text-xs font-semibold text-[#1877F2] dark:text-[#60A5FA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.chat.resetDefaultThemeBtn}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {CHAT_THEME_PRESETS.map((preset) => {
                const isSelected = currentTheme.presetId === preset.id;
                const label = language === 'hi' ? preset.nameHi : preset.nameEn;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    aria-pressed={isSelected}
                    className={`relative rounded-2xl p-2.5 border text-left transition-all cursor-pointer flex flex-col items-center gap-2 min-h-[88px] justify-center ${
                      isSelected
                        ? 'border-[#1877F2] bg-blue-50/70 dark:bg-blue-500/15 ring-2 ring-[#1877F2]/30'
                        : 'border-slate-200 dark:border-[#242429] bg-white dark:bg-[#17171B] hover:border-slate-300 dark:hover:border-[#3A3A42]'
                    }`}
                  >
                    <span
                      className="w-10 h-10 rounded-full shadow-md flex items-center justify-center text-white border-2 border-white dark:border-[#111113]"
                      style={{ background: preset.swatchGradient }}
                    >
                      {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                    </span>
                    <span className="text-[11px] font-bold text-slate-800 dark:text-[#E4E6EB] text-center leading-tight line-clamp-1 w-full">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleGalleryFileChange(e)}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>
    </div>,
    document.body
  );
}

interface ChatRecycleBinModalProps {
  isOpen: boolean;
  contactName: string;
  currentUserName: string;
  items: RecycleBinMessageItem[];
  onRestore: (messageId: string) => void;
  onDeleteForever: (messageId: string) => void;
  onEmptyBin: () => void;
  onClose: () => void;
}

export function ChatRecycleBinModal({
  isOpen,
  contactName,
  currentUserName,
  items,
  onRestore,
  onDeleteForever,
  onEmptyBin,
  onClose,
}: ChatRecycleBinModalProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<RecycleBinTab>('chat');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isOpen && voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
      setPlayingVoiceId(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (voiceAudioRef.current) {
        voiceAudioRef.current.pause();
        voiceAudioRef.current = null;
      }
    };
  }, []);

  if (!isOpen || typeof document === 'undefined') return null;

  const photoItems = items.filter((item) => item.attachment?.type === 'photo');
  const videoItems = items.filter((item) => item.attachment?.type === 'video');
  const chatItems = items.filter(
    (item) =>
      item.attachment?.type !== 'photo' && item.attachment?.type !== 'video'
  );

  const toggleVoicePreview = (item: RecycleBinMessageItem) => {
    const audioUrl = item.attachment?.url;
    if (!audioUrl) return;
    if (playingVoiceId === item.id && voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
      setPlayingVoiceId(null);
      return;
    }
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    const audio = new Audio(audioUrl);
    voiceAudioRef.current = audio;
    setPlayingVoiceId(item.id);
    audio.onended = () => {
      setPlayingVoiceId(null);
      voiceAudioRef.current = null;
    };
    audio.onerror = () => {
      setPlayingVoiceId(null);
      voiceAudioRef.current = null;
    };
    void audio.play().catch(() => {
      setPlayingVoiceId(null);
      voiceAudioRef.current = null;
    });
  };

  const getChatItemSummary = (item: RecycleBinMessageItem): string => {
    if (item.text.trim()) return item.text;
    const type = item.attachment?.type;
    if (type === 'voice') {
      return `${t.chat.voiceNotePreviewLabel} · ${formatShortDuration(
        item.attachment?.durationSec
      )}`;
    }
    if (type === 'file') return item.attachment?.fileName || t.chat.replyMediaFile;
    if (type === 'contact')
      return item.attachment?.contactName || t.chat.contactCardLabel;
    if (type === 'sticker') return item.attachment?.label || t.chat.replyMediaSticker;
    if (type === 'gif') return item.attachment?.label || t.chat.replyMediaGif;
    if (type === 'poll') return item.attachment?.pollQuestion || 'Poll';
    if (type === 'location')
      return item.attachment?.locationLabel || t.chat.locationCardBadge;
    if (type === 'invite') return t.chat.inviteCardHeadline;
    return t.chat.mediaAttachmentPreview;
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recycle-bin-modal-title"
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3
                id="recycle-bin-modal-title"
                className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate"
              >
                {t.chat.recycleBinModalTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] truncate">
                {t.chat.recycleBinModalSub(contactName)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onEmptyBin}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t.chat.emptyBinBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-600 dark:text-[#B0B3B8] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3 Dedicated Top Tabs: Chat | Photo | Video */}
        <div className="px-4 pt-3 pb-2 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-[#1B1B1F]">
            {(
              [
                {
                  id: 'chat' as RecycleBinTab,
                  label: t.chat.recycleTabChat(chatItems.length),
                  icon: MessageSquare,
                },
                {
                  id: 'photo' as RecycleBinTab,
                  label: t.chat.recycleTabPhoto(photoItems.length),
                  icon: ImageIcon,
                },
                {
                  id: 'video' as RecycleBinTab,
                  label: t.chat.recycleTabVideo(videoItems.length),
                  icon: Film,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap truncate tabular-nums ${
                    isSelected
                      ? 'btn-royal-glow'
                      : 'text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-4 pt-2 overflow-y-auto flex-1 space-y-2.5">
          {activeTab === 'chat' && (
            <>
              {chatItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-300 dark:text-[#4B4F56] mx-auto" />
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B0B3B8]">
                    {t.chat.recycleEmptyChat}
                  </p>
                </div>
              ) : (
                chatItems.map((item) => {
                  const isVoice = item.attachment?.type === 'voice';
                  const isPlaying = playingVoiceId === item.id;
                  const senderLabel =
                    item.sender === currentUserName
                      ? t.chat.replyYouLabel
                      : contactName;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-slate-50 dark:bg-[#17171B] border border-slate-200/80 dark:border-[#242429] p-3 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1877F2] dark:text-[#60A5FA]">
                            <span className="truncate">{senderLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-500 dark:text-[#B0B3B8] font-medium tabular-nums shrink-0">
                              {formatLiveMessageTime(item.timestamp, item.time, language)}
                            </span>
                          </div>
                          {isVoice ? (
                            <div className="mt-1.5 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleVoicePreview(item)}
                                aria-label={
                                  isPlaying
                                    ? t.chat.voiceNotePauseAria
                                    : t.chat.voiceNotePlayAria
                                }
                                className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                {isPlaying ? (
                                  <Pause className="w-3.5 h-3.5 fill-current" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 fill-current translate-x-[1px]" />
                                )}
                              </button>
                              <div className="min-w-0 flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-[#E4E6EB]">
                                <Mic className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                                <span className="truncate tabular-nums">
                                  {getChatItemSummary(item)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-1 text-xs sm:text-sm text-slate-800 dark:text-[#E4E6EB] break-words line-clamp-3">
                              {getChatItemSummary(item)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60 dark:border-[#242429]">
                        <span className="text-[10px] text-slate-400 dark:text-[#8E929B] tabular-nums truncate">
                          {t.chat.deletedAtPrefix}:{' '}
                          {formatLiveMessageTime(item.deletedAt, item.time, language)}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRestore(item.id)}
                            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#1877F2]/12 hover:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.chat.restoreBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteForever(item.id)}
                            aria-label={t.chat.deleteForeverBtn}
                            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.chat.deleteForeverBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          )}

          {activeTab === 'photo' && (
            <>
              {photoItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <ImageIcon className="w-8 h-8 text-slate-300 dark:text-[#4B4F56] mx-auto" />
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B0B3B8]">
                    {t.chat.recycleEmptyPhoto}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {photoItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-slate-50 dark:bg-[#17171B] border border-slate-200/80 dark:border-[#242429] overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[4/3] w-full bg-slate-200 dark:bg-[#242429] overflow-hidden">
                        <RecyclePhotoThumb
                          src={item.attachment?.url}
                          localMediaId={item.attachment?.localMediaId}
                          alt={item.text || item.attachment?.label || 'Photo'}
                        />
                        <span className="pointer-events-none absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-semibold tabular-nums">
                          {formatLiveMessageTime(item.timestamp, item.time, language)}
                        </span>
                      </div>
                      <div className="p-2 flex flex-col gap-1.5">
                        {item.text && (
                          <p className="text-[11px] text-slate-700 dark:text-[#E4E6EB] truncate">
                            {item.text}
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestore(item.id)}
                            className="min-h-[34px] px-2 py-1 rounded-xl bg-[#1877F2]/12 hover:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3 h-3 shrink-0" />
                            <span className="truncate">{t.chat.restoreBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteForever(item.id)}
                            aria-label={t.chat.deleteForeverBtn}
                            className="min-h-[34px] px-2 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{t.chat.deleteMarkedBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'video' && (
            <>
              {videoItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Film className="w-8 h-8 text-slate-300 dark:text-[#4B4F56] mx-auto" />
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B0B3B8]">
                    {t.chat.recycleEmptyVideo}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {videoItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-slate-50 dark:bg-[#17171B] border border-slate-200/80 dark:border-[#242429] p-2.5 flex items-center gap-3"
                    >
                      <div className="w-24 h-20 rounded-xl overflow-hidden shrink-0">
                        <RecycleVideoThumb
                          src={item.attachment?.url}
                          localMediaId={item.attachment?.localMediaId}
                          posterUrl={item.attachment?.posterUrl}
                          durationSec={item.attachment?.durationSec}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-[#E4E6EB] truncate">
                            {item.text ||
                              item.attachment?.fileName ||
                              item.attachment?.label ||
                              'Video'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#B0B3B8] tabular-nums truncate">
                            {formatLiveMessageTime(item.timestamp, item.time, language)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestore(item.id)}
                            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#1877F2]/12 hover:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.chat.restoreBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteForever(item.id)}
                            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.chat.deleteForeverBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
// === END: CHAT ===
