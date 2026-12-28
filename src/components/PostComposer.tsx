import { ChangeEvent, FormEvent, RefObject, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Film,
  ImagePlus,
  Loader2,
  Radio,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { MediaAttachment, MediaVisualEdits, ProEditorMediaSlot } from '../types';
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_ACCEPT,
  isSupportedImageFile,
  isSupportedVideoFile,
} from '../utils/cameraStream';
import { persistMediaAsset } from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';
import { EmojiGifPicker, MediaAttachmentPreview } from './EmojiGifPicker';
import { UserAvatar } from './UserAvatar';

export interface CapturedMediaPayload {
  url: string;
  file?: Blob | File | null;
  localMediaId?: string;
  posterUrl?: string;
}

interface PostComposerProps {
  userName: string;
  userAvatarUrl?: string | null;
  userCity?: string;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  capturedPhoto?: CapturedMediaPayload | null;
  onClearCapturedPhoto?: () => void;
  capturedVideo?: CapturedMediaPayload | null;
  onClearCapturedVideo?: () => void;
  onCreatePost: (
    text: string,
    mediaUrl: string | null,
    mediaType: 'image' | 'video',
    attachment?: MediaAttachment,
    mediaMeta?: {
      localMediaId?: string;
      posterUrl?: string;
      mediaEdits?: MediaVisualEdits;
    }
  ) => void;
  onAddStory?: (
    caption: string,
    image: string,
    mediaType?: 'image' | 'video',
    mediaEdits?: MediaVisualEdits,
    mediaMeta?: { localMediaId?: string; posterUrl?: string }
  ) => void;
  onShowToast?: (message: string) => void;
  onOpenCamera: () => void;
  onOpenLive: () => void;
  onOpenFullComposer?: () => void;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
}

export function PostComposer({
  userName,
  userAvatarUrl,
  textareaRef,
  capturedPhoto,
  onClearCapturedPhoto,
  capturedVideo,
  onClearCapturedVideo,
  onCreatePost,
  onOpenCamera,
  onOpenLive,
  onOpenFullComposer,
  onOpenProEditor,
}: PostComposerProps) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaFile, setMediaFile] = useState<Blob | File | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaLocalId, setMediaLocalId] = useState<string | undefined>(undefined);
  const [mediaPosterUrl, setMediaPosterUrl] = useState<string | undefined>(undefined);
  const [mediaEdits, setMediaEdits] = useState<MediaVisualEdits | undefined>(undefined);
  const [selectedAttachment, setSelectedAttachment] = useState<MediaAttachment | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadSuccessBanner, setUploadSuccessBanner] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const localTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const activeTextareaRef = textareaRef ?? localTextareaRef;

  useEffect(() => {
    if (capturedPhoto?.url) {
      setMediaPreview(capturedPhoto.url);
      setMediaFile(capturedPhoto.file ?? null);
      setMediaType('image');
      setMediaLocalId(capturedPhoto.localMediaId);
      setMediaPosterUrl(capturedPhoto.posterUrl);
      setMediaEdits(undefined);
      setFileError(null);
      setUploadSuccessBanner(false);
      onClearCapturedPhoto?.();
    }
  }, [capturedPhoto, onClearCapturedPhoto]);

  useEffect(() => {
    if (capturedVideo?.url) {
      setMediaPreview(capturedVideo.url);
      setMediaFile(capturedVideo.file ?? null);
      setMediaType('video');
      setMediaLocalId(capturedVideo.localMediaId);
      setMediaPosterUrl(capturedVideo.posterUrl);
      setMediaEdits(undefined);
      setFileError(null);
      setUploadSuccessBanner(false);
      onClearCapturedVideo?.();
    }
  }, [capturedVideo, onClearCapturedVideo]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isSupportedImageFile(file)) {
      setFileError(t.composer.unsupportedFormat);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFileError(t.common.photoTooLarge);
      e.target.value = '';
      return;
    }

    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }

    setFileError(null);
    setUploadSuccessBanner(false);
    const objectUrl = URL.createObjectURL(file);
    setMediaPreview(objectUrl);
    setMediaFile(file);
    setMediaType('image');
    setMediaLocalId(undefined);
    setMediaPosterUrl(undefined);
    setMediaEdits(undefined);
    e.target.value = '';
  };

  const handleVideoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isSupportedVideoFile(file)) {
      setFileError(t.composer.videoOnly);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_VIDEO_BYTES) {
      setFileError(t.composer.videoTooLarge);
      e.target.value = '';
      return;
    }

    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }

    setFileError(null);
    setUploadSuccessBanner(false);
    const objectUrl = URL.createObjectURL(file);
    setMediaFile(file);
    setMediaPreview(objectUrl);
    setMediaType('video');
    setMediaLocalId(undefined);
    setMediaPosterUrl(undefined);
    setMediaEdits(undefined);
    e.target.value = '';
  };

  const clearMedia = () => {
    if (mediaPreview && mediaPreview.startsWith('blob:')) {
      URL.revokeObjectURL(mediaPreview);
    }
    setMediaPreview(null);
    setMediaFile(null);
    setMediaType('image');
    setMediaLocalId(undefined);
    setMediaPosterUrl(undefined);
    setMediaEdits(undefined);
    setSelectedAttachment(null);
    setFileError(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isUploading) return;

    const trimmed = text.trim();
    if (!trimmed && !mediaPreview && !mediaFile && !selectedAttachment) return;

    // Persist binary media permanently in IndexedDB + upload to backend
    const isAlreadyPersisted =
      mediaPreview?.startsWith('/api/media/') || mediaPreview?.startsWith('idb://');

    if (mediaFile && !isAlreadyPersisted) {
      setIsUploading(true);
      setUploadProgress(0);
      setFileError(null);

      try {
        const persisted = await persistMediaAsset(mediaFile, mediaType, setUploadProgress);
        onCreatePost(
          trimmed,
          persisted.url,
          persisted.mediaType,
          selectedAttachment ?? undefined,
          {
            localMediaId: persisted.localMediaId || undefined,
            posterUrl: persisted.posterUrl,
            mediaEdits,
          }
        );
        setText('');
        clearMedia();
        setUploadSuccessBanner(true);
        window.setTimeout(() => setUploadSuccessBanner(false), 3200);
      } catch (err) {
        if (err instanceof MediaUploadError) {
          if (err.code === 'UNSUPPORTED_FORMAT') {
            setFileError(t.composer.unsupportedFormat);
          } else if (err.code === 'FILE_TOO_LARGE') {
            setFileError(
              mediaType === 'video' ? t.composer.videoTooLarge : t.common.photoTooLarge
            );
          } else {
            setFileError(err.message || t.composer.uploadError);
          }
        } else {
          setFileError(t.composer.uploadError);
        }
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
      return;
    }

    const safeMediaUrl = mediaPreview?.startsWith('blob:') ? null : mediaPreview;
    onCreatePost(trimmed, safeMediaUrl, mediaType, selectedAttachment ?? undefined, {
      localMediaId: mediaLocalId,
      posterUrl: mediaPosterUrl,
      mediaEdits,
    });
    setText('');
    clearMedia();
    setUploadSuccessBanner(true);
    window.setTimeout(() => setUploadSuccessBanner(false), 3200);
  };

  const handleInsertEmoji = (emoji: string) => {
    const el = textareaRef?.current;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      setText((prev) => prev.slice(0, start) + emoji + prev.slice(end));
      requestAnimationFrame(() => {
        el.focus();
        const nextPos = start + emoji.length;
        el.setSelectionRange(nextPos, nextPos);
      });
    } else {
      setText((prev) => `${prev}${emoji}`);
    }
  };

  const canSubmit =
    text.trim().length > 0 ||
    mediaPreview !== null ||
    mediaFile !== null ||
    selectedAttachment !== null;

  return (
    <>
      <section
        aria-label={t.composer.sectionLabel}
        className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-3.5 sm:p-4"
      >
        <form onSubmit={handleSubmit}>
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <UserAvatar name={userName} avatarUrl={userAvatarUrl} />
            {onOpenFullComposer && !mediaPreview && !selectedAttachment ? (
              <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-[#F0F2F5] dark:bg-[#1B1B1F] hover:bg-slate-200/80 dark:hover:bg-[#232329] border border-transparent dark:border-[#242429] rounded-full px-3.5 transition-colors">
                <button
                  type="button"
                  onClick={onOpenFullComposer}
                  aria-label={t.composer.ariaLabel}
                  className="flex-1 min-w-0 min-h-[42px] py-2 text-left text-sm text-slate-500 dark:text-[#B0B3B8] truncate cursor-pointer focus:outline-none"
                >
                  {t.composer.placeholder}
                </button>
                <button
                  type="button"
                  onClick={onOpenFullComposer}
                  aria-label={t.emojiGifPicker.triggerAria}
                  className="min-h-[34px] px-2 py-1 rounded-xl bg-white/80 dark:bg-[#2A2A30] text-xs font-bold text-[#FF9933] flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>😊</span>
                  <span className="text-[11px] font-extrabold text-slate-700 dark:text-[#E4E6EB]">
                    3D
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-[#F0F2F5] dark:bg-[#1B1B1F] border border-transparent dark:border-[#242429] rounded-2xl px-2.5 focus-within:bg-white dark:focus-within:bg-[#1B1B1F] focus-within:ring-2 focus-within:ring-[#1877F2]/30 focus-within:border-[#1877F2] transition-all">
                <textarea
                  ref={activeTextareaRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={text.includes('\n') || text.length > 55 ? 3 : 1}
                  placeholder={t.composer.placeholder}
                  aria-label={t.composer.ariaLabel}
                  className="flex-1 min-w-0 min-h-[42px] px-1.5 py-2.5 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] resize-none focus:outline-none"
                />
                <EmojiGifPicker
                  placement="bottom"
                  align="right"
                  targetInputRef={activeTextareaRef}
                  onSelectEmoji={handleInsertEmoji}
                  onSelectAttachment={(attachment) => setSelectedAttachment(attachment)}
                />
              </div>
            )}
          </div>

          {selectedAttachment && (
            <div className="mt-3 flex items-center justify-start">
              <MediaAttachmentPreview
                attachment={selectedAttachment}
                onRemove={() => setSelectedAttachment(null)}
              />
            </div>
          )}

          {mediaPreview && (
            <div className="relative mt-3 rounded-xl overflow-hidden border border-slate-200 dark:border-[#242429] bg-black">
              {mediaType === 'video' ? (
                <video
                  src={mediaPreview}
                  controls
                  playsInline
                  className="w-full max-h-72 object-contain bg-black"
                />
              ) : (
                <img
                  src={mediaPreview}
                  alt={t.composer.previewAlt}
                  className="w-full max-h-72 object-contain mx-auto"
                />
              )}

              <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
                {onOpenProEditor && (
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() =>
                      onOpenProEditor({
                        source: 'post',
                        mediaUrl: mediaPreview,
                        mediaFile,
                        mediaType,
                        caption: text,
                        mediaEdits,
                        onApplyEdits: (updated) => {
                          if (
                            mediaPreview.startsWith('blob:') &&
                            updated.mediaUrl !== mediaPreview
                          ) {
                            URL.revokeObjectURL(mediaPreview);
                          }
                          setMediaPreview(updated.mediaUrl);
                          if (updated.mediaFile !== undefined) {
                            setMediaFile(updated.mediaFile);
                          }
                          if (updated.mediaType) {
                            setMediaType(updated.mediaType);
                          }
                          if (updated.mediaEdits !== undefined) {
                            setMediaEdits(updated.mediaEdits);
                          }
                          if (updated.caption !== undefined) {
                            setText(updated.caption);
                          }
                          if (updated.posterUrl) {
                            setMediaPosterUrl(updated.posterUrl);
                          }
                        },
                      })
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-900 disabled:opacity-50 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF9933]" />
                    <span>{t.composer.cropEditBtn}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={clearMedia}
                  aria-label={t.composer.removeMedia}
                  className="min-h-[36px] min-w-[36px] rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {isUploading && (
            <div className="mt-3 space-y-1.5" role="status" aria-live="polite">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1877F2] dark:text-[#60A5FA] tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.composer.uploadingStatus(uploadProgress)}</span>
                </span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#1B1B1F] overflow-hidden">
                <div
                  className="h-full bg-[#1877F2] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {uploadSuccessBanner && (
            <div
              role="status"
              className="mt-2.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.composer.uploadSuccess}</span>
            </div>
          )}

          {fileError && (
            <div
              role="alert"
              className="mt-2.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-800/60 text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-1.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{fileError}</span>
            </div>
          )}

          <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-[#242429] grid grid-cols-4 gap-1">
            <button
              type="button"
              disabled={isUploading}
              onClick={onOpenCamera}
              className="min-h-[42px] px-1.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1B1B1F] disabled:opacity-50 text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4 text-[#1877F2] shrink-0" />
              <span>{t.composer.camera}</span>
            </button>

            <label className="min-h-[42px] px-1.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap">
              <ImagePlus className="w-4 h-4 text-[#138808] dark:text-emerald-400 shrink-0" />
              <span>{t.composer.photo}</span>
              <input
                ref={photoInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                disabled={isUploading}
                onChange={handlePhotoChange}
                className="sr-only"
              />
            </label>

            <label className="min-h-[42px] px-1.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap">
              <Film className="w-4 h-4 text-[#FF9933] shrink-0" />
              <span>{t.composer.video}</span>
              <input
                ref={videoInputRef}
                type="file"
                accept={VIDEO_ACCEPT}
                disabled={isUploading}
                onChange={handleVideoChange}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              disabled={isUploading}
              onClick={onOpenLive}
              className="min-h-[42px] px-1.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#1B1B1F] disabled:opacity-50 text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Radio className="w-4 h-4 text-[#E41E3F] shrink-0" />
              <span>{t.composer.live}</span>
            </button>
          </div>

          {canSubmit && (
            <div className="mt-2.5 flex justify-end">
              <button
                type="submit"
                disabled={isUploading}
                className="min-h-[42px] px-5 py-2 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-60 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Send className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {isUploading ? t.composer.uploadingStatus(uploadProgress) : t.composer.postBtn}
                </span>
              </button>
            </div>
          )}
        </form>
      </section>
    </>
  );
}
