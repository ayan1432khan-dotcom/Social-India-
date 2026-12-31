import {
  CSSProperties,
  ChangeEvent,
  FormEvent,
  forwardRef,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  Pause,
  Plus,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { COVER_IMAGE_URL, getAvatarColor, getInitial } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { MediaAttachment, MediaVisualEdits, ProEditorMediaSlot, StoryItem } from '../types';
import {
  GALLERY_ACCEPT,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  isSupportedImageFile,
  isSupportedVideoFile,
} from '../utils/cameraStream';
import {
  persistMediaAsset,
  saveDataUrlToIndexedDB,
  usePersistentMedia,
} from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';
import { formatPostTimestamp } from '../utils/timeFormat';
import { EmojiGifPicker, insertTextAtCursor } from './EmojiGifPicker';
import { getMusicTrackAudioUrl } from './editor/VideoEditorTools';
import { ResilientImage } from './ResilientImage';

interface StoriesBarProps {
  stories: StoryItem[];
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  userCity?: string;
  isProfileLocked?: boolean;
  externalStoryPhoto?: string | null;
  externalStoryFile?: Blob | File | null;
  externalStoryMediaType?: 'image' | 'video';
  onClearExternalStoryPhoto?: () => void;
  // === START: NOTIFICATION ROUTING ===
  externalOpenStoryId?: string | null;
  onClearExternalOpenStoryId?: () => void;
  // === END: NOTIFICATION ROUTING ===
  onOpenCameraForStory?: () => void;
  onAddStory: (
    caption: string,
    image: string,
    mediaType?: 'image' | 'video',
    mediaEdits?: MediaVisualEdits,
    mediaMeta?: { localMediaId?: string; posterUrl?: string }
  ) => void;
  onMarkViewed: (storyId: string) => void;
  onOpenUserProfile?: (userName: string) => void;
  onReplyStory?: (
    authorName: string,
    replyText: string,
    attachment?: MediaAttachment
  ) => void;
  onShowToast?: (message: string) => void;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
}

interface PersistentStoryVideoProps {
  src: string;
  localMediaId?: string;
  posterUrl?: string;
  muted?: boolean;
  loop?: boolean;
  autoPlay?: boolean;
  playsInline?: boolean;
  ariaHidden?: boolean;
  style?: CSSProperties;
  className?: string;
  onLoadedMetadata?: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onTimeUpdate?: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
}

const PersistentStoryVideo = forwardRef<HTMLVideoElement, PersistentStoryVideoProps>(
  function PersistentStoryVideo(
    {
      src,
      localMediaId,
      posterUrl,
      muted,
      loop,
      autoPlay,
      playsInline = true,
      ariaHidden,
      style,
      className,
      onLoadedMetadata,
      onTimeUpdate,
    },
    ref
  ) {
    const { resolvedSrc, posterSrc } = usePersistentMedia(
      src,
      localMediaId,
      posterUrl
    );
    if (!resolvedSrc) {
      return posterSrc ? (
        <img
          src={posterSrc}
          alt=""
          aria-hidden={ariaHidden}
          style={style}
          className={className}
        />
      ) : (
        <div aria-hidden={ariaHidden} style={style} className={className} />
      );
    }
    return (
      <video
        ref={ref}
        src={resolvedSrc}
        poster={posterSrc}
        muted={muted}
        loop={loop}
        autoPlay={autoPlay}
        playsInline={playsInline}
        aria-hidden={ariaHidden}
        style={style}
        className={className}
        onLoadedMetadata={onLoadedMetadata}
        onTimeUpdate={onTimeUpdate}
      />
    );
  }
);

export function StoriesBar({
  stories,
  currentUserName,
  currentUserAvatarUrl,
  isProfileLocked = false,
  externalStoryPhoto,
  externalStoryFile,
  externalStoryMediaType = 'image',
  onClearExternalStoryPhoto,
  externalOpenStoryId,
  onClearExternalOpenStoryId,
  onOpenCameraForStory,
  onAddStory,
  onMarkViewed,
  onOpenUserProfile,
  onReplyStory,
  onShowToast,
  onOpenProEditor,
}: StoriesBarProps) {
  const { language, t } = useLanguage();
  const STORY_DURATION_MS = 5000;
  const QUICK_STORY_REACTIONS = ['❤️', '😂', '🔥', '👏'] as const;

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyToast, setReplyToast] = useState<string | null>(null);
  const [floatingEmoji, setFloatingEmoji] = useState<{ id: number; emoji: string } | null>(null);
  const [storyProgress, setStoryProgress] = useState(0);
  const [isHoldingPause, setIsHoldingPause] = useState(false);
  const [isReplyFocused, setIsReplyFocused] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [caption, setCaption] = useState('');
  const [previewImage, setPreviewImage] = useState<string>(COVER_IMAGE_URL);
  const [storyMediaType, setStoryMediaType] = useState<'image' | 'video'>('image');
  const [storyFile, setStoryFile] = useState<Blob | File | null>(null);
  const [storyMediaEdits, setStoryMediaEdits] = useState<MediaVisualEdits | undefined>(undefined);
  const [storyPosterUrl, setStoryPosterUrl] = useState<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replyInputRef = useRef<HTMLInputElement | null>(null);
  const captionInputRef = useRef<HTMLInputElement | null>(null);
  const storyVideoRef = useRef<HTMLVideoElement | null>(null);
  const storyAudioRef = useRef<HTMLAudioElement | null>(null);
  const storyStageRef = useRef<HTMLDivElement | null>(null);
  const elapsedMsRef = useRef<number>(0);
  const pressInfoRef = useRef<{
    startTime: number;
    startX: number;
    startY: number;
    pointerId: number;
  } | null>(null);

  useEffect(() => {
    if (externalStoryPhoto) {
      setPreviewImage(externalStoryPhoto);
      setStoryFile(externalStoryFile ?? null);
      setStoryMediaType(externalStoryMediaType);
      setStoryMediaEdits(undefined);
      setStoryPosterUrl(undefined);
      setError(null);
      setIsCreating(true);
      onClearExternalStoryPhoto?.();
    }
  }, [
    externalStoryPhoto,
    externalStoryFile,
    externalStoryMediaType,
    onClearExternalStoryPhoto,
  ]);

  // === START: NOTIFICATION ROUTING ===
  useEffect(() => {
    if (!externalOpenStoryId) return;
    const idx = stories.findIndex((s) => s.id === externalOpenStoryId);
    if (idx >= 0) {
      setIsCreating(false);
      setActiveIndex(idx);
    } else {
      onShowToast?.(t.notifications.contentUnavailableToast);
    }
    onClearExternalOpenStoryId?.();
  }, [
    externalOpenStoryId,
    stories,
    onClearExternalOpenStoryId,
    onShowToast,
    t.notifications.contentUnavailableToast,
  ]);
  // === END: NOTIFICATION ROUTING ===

  const activeStory = activeIndex !== null ? stories[activeIndex] ?? null : null;
  const isViewerPaused = isHoldingPause || isReplyFocused || isCreating;

  useEffect(() => {
    setReplyText('');
    setReplyToast(null);
    setFloatingEmoji(null);
    setIsHoldingPause(false);
    setIsReplyFocused(false);
    elapsedMsRef.current = 0;
    setStoryProgress(0);
    if (activeStory && !activeStory.viewed) {
      onMarkViewed(activeStory.id);
    }
  }, [activeStory?.id, onMarkViewed]);

  // 5-second segmented progress bar auto-advance with press-and-hold pause support
  useEffect(() => {
    if (activeIndex === null || !activeStory) return;
    if (isViewerPaused) {
      storyVideoRef.current?.pause();
      storyAudioRef.current?.pause();
      return;
    }

    storyVideoRef.current?.play().catch(() => {});
    storyAudioRef.current?.play().catch(() => {});

    let lastTick = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(120, Math.max(0, now - lastTick));
      lastTick = now;
      elapsedMsRef.current += dt;
      const pct = Math.min(100, (elapsedMsRef.current / STORY_DURATION_MS) * 100);
      setStoryProgress(pct);

      if (elapsedMsRef.current >= STORY_DURATION_MS) {
        if (activeIndex < stories.length - 1) {
          setActiveIndex(activeIndex + 1);
        } else {
          setActiveIndex(null);
        }
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeIndex, activeStory, isViewerPaused, stories.length]);

  const goToPrevStory = () => {
    if (activeIndex === null) return;
    if (activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    } else {
      elapsedMsRef.current = 0;
      setStoryProgress(0);
    }
  };

  const goToNextStory = () => {
    if (activeIndex === null) return;
    if (activeIndex < stories.length - 1) {
      setActiveIndex(activeIndex + 1);
    } else {
      setActiveIndex(null);
    }
  };

  const sendStoryReply = (textValue: string, attachment?: MediaAttachment, quickEmoji?: string) => {
    if (!activeStory || !onReplyStory) return;
    const trimmed = textValue.trim();
    if (!trimmed && !attachment) return;
    onReplyStory(activeStory.author, trimmed, attachment);
    setReplyText('');
    if (quickEmoji) {
      setFloatingEmoji({ id: Date.now(), emoji: quickEmoji });
      window.setTimeout(() => setFloatingEmoji(null), 780);
    }
    setReplyToast(t.stories.replySentToast(activeStory.author));
    window.setTimeout(() => setReplyToast(null), 2200);
  };

  useEffect(() => {
    if (activeIndex === null && !isCreating) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading) {
        setActiveIndex(null);
        setIsCreating(false);
      } else if (activeIndex !== null && e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev !== null && prev < stories.length - 1 ? prev + 1 : null
        );
      } else if (activeIndex !== null && e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, isCreating, isUploading, stories.length]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = isSupportedVideoFile(file);
    const isImage = isSupportedImageFile(file);
    if (!isImage && !isVideo) {
      setError(t.common.photoOnly);
      e.target.value = '';
      return;
    }
    // Unlimited photo & video upload size enabled
    if (previewImage.startsWith('blob:')) {
      URL.revokeObjectURL(previewImage);
    }
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setPreviewImage(objectUrl);
    setStoryMediaType(isVideo ? 'video' : 'image');
    setStoryFile(file);
    setStoryMediaEdits(undefined);
    setStoryPosterUrl(undefined);
    setIsCreating(true);
    e.target.value = '';
    if (onOpenProEditor) {
      onOpenProEditor({
        source: 'story',
        mediaUrl: objectUrl,
        mediaFile: file,
        mediaType: isVideo ? 'video' : 'image',
        caption,
        onApplyEdits: (updated) => {
          setPreviewImage(updated.mediaUrl);
          if (updated.mediaFile !== undefined) {
            setStoryFile(updated.mediaFile);
          }
          if (updated.mediaType) {
            setStoryMediaType(updated.mediaType);
          }
          if (updated.mediaEdits !== undefined) {
            setStoryMediaEdits(updated.mediaEdits);
          }
          if (updated.caption !== undefined) {
            setCaption(updated.caption);
          }
          if (updated.posterUrl) {
            setStoryPosterUrl(updated.posterUrl);
          }
          setIsCreating(true);
        },
      });
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isUploading) return;

    const trimmed = caption.trim();
    if (!trimmed) {
      setError(t.stories.captionRequired);
      return;
    }

    let finalImageUrl = previewImage;
    let finalLocalMediaId: string | undefined;
    let finalPosterUrl: string | undefined;
    const isAlreadyPersisted = previewImage.startsWith('idb://');

    if (storyFile && !isAlreadyPersisted) {
      setIsUploading(true);
      setUploadProgress(0);
      setError(null);
      try {
        const persisted = await persistMediaAsset(
          storyFile,
          storyMediaType,
          setUploadProgress
        );
        finalImageUrl = persisted.url;
        finalLocalMediaId = persisted.localMediaId;
        finalPosterUrl = persisted.posterUrl;
      } catch (err) {
        setError(
          err instanceof MediaUploadError && err.message
            ? err.message
            : t.composer.uploadError
        );
        setIsUploading(false);
        setUploadProgress(0);
        return;
      }
      setIsUploading(false);
      setUploadProgress(0);
    } else if (!isAlreadyPersisted && previewImage.startsWith('blob:')) {
      setIsUploading(true);
      setUploadProgress(0);
      setError(null);
      try {
        const res = await fetch(previewImage);
        const blob = await res.blob();
        const persisted = await persistMediaAsset(
          blob,
          storyMediaType,
          setUploadProgress
        );
        finalImageUrl = persisted.url;
        finalLocalMediaId = persisted.localMediaId;
        finalPosterUrl = persisted.posterUrl;
      } catch {
        setError(t.composer.uploadError);
        setIsUploading(false);
        setUploadProgress(0);
        return;
      }
      setIsUploading(false);
      setUploadProgress(0);
    } else if (previewImage.startsWith('data:')) {
      const localId = await saveDataUrlToIndexedDB(
        previewImage,
        storyMediaType === 'video' ? 'video' : 'image'
      );
      if (localId) {
        finalImageUrl = `idb://${localId}`;
        finalLocalMediaId = localId;
      }
    }

    onAddStory(
      trimmed,
      finalImageUrl,
      storyMediaType,
      storyMediaEdits,
      finalLocalMediaId || finalPosterUrl || storyPosterUrl
        ? { localMediaId: finalLocalMediaId, posterUrl: finalPosterUrl || storyPosterUrl }
        : undefined
    );
    setCaption('');
    setPreviewImage(COVER_IMAGE_URL);
    setStoryMediaType('image');
    setStoryFile(null);
    setStoryMediaEdits(undefined);
    setStoryPosterUrl(undefined);
    setError(null);
    setIsCreating(false);
  };

  return (
    <>
      <section
        aria-label={t.stories.sectionLabel}
        className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-3.5"
      >
        {isProfileLocked && (
          <p className="mb-2 text-[11px] font-semibold text-[#1877F2] dark:text-[#60A5FA] px-0.5">
            {t.profile.lockProfile.storiesRestrictedNote}
          </p>
        )}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {/* Facebook-style Create Story Tile */}
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="w-[96px] h-[155px] rounded-xl border border-slate-200 dark:border-[#242429] bg-white dark:bg-[#111113] overflow-hidden flex flex-col shrink-0 text-center transition-colors cursor-pointer group"
          >
            <div className="relative h-[64%] w-full bg-slate-100 dark:bg-[#1B1B1F] overflow-hidden flex items-center justify-center">
              {currentUserAvatarUrl ? (
                <ResilientImage
                  src={currentUserAvatarUrl}
                  alt={currentUserName}
                  variant="thumb"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <span className="font-display text-2xl font-extrabold text-[#1877F2]">
                  {getInitial(currentUserName)}
                </span>
              )}
            </div>
            <div className="relative flex-1 flex flex-col items-center justify-end pb-2.5 px-1.5">
              <div className="absolute -top-4 w-8 h-8 rounded-full bg-[#1877F2] text-white border-[3px] border-white dark:border-[#111113] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <Plus className="w-4 h-4" strokeWidth={2.8} />
              </div>
              <span className="text-[11px] font-bold text-slate-900 dark:text-[#E4E6EB] leading-tight">
                {t.stories.createStory}
              </span>
            </div>
          </button>

          {/* Story Cards */}
          {stories.map((story, index) => (
            <div
              key={story.id}
              className="relative w-[96px] h-[152px] rounded-xl overflow-hidden shrink-0 group"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={t.stories.storyOf(story.author)}
                className="absolute inset-0 w-full h-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
              >
                {story.mediaType === 'video' ? (
                  <PersistentStoryVideo
                    src={story.image}
                    localMediaId={story.localMediaId}
                    posterUrl={story.posterUrl}
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <ResilientImage
                    src={story.image}
                    alt={t.stories.storyOf(story.author)}
                    variant="thumb"
                    localMediaId={story.localMediaId}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/25" />
              </button>

              <button
                type="button"
                onClick={() => onOpenUserProfile?.(story.author)}
                aria-label={t.userProfile.viewProfileAria(story.author)}
                className={`relative z-10 m-2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border-2 cursor-pointer hover:scale-105 transition-transform ${
                  story.viewed ? 'border-white/70' : 'border-[#1877F2]'
                } ${getAvatarColor(story.author)}`}
              >
                {getInitial(story.author)}
              </button>

              <button
                type="button"
                onClick={() => onOpenUserProfile?.(story.author)}
                className="absolute bottom-2 left-2 right-2 z-10 text-left cursor-pointer hover:underline"
              >
                <p className="text-[11.5px] font-bold text-white leading-tight line-clamp-2 drop-shadow-xs">
                  {story.author}
                </p>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Full-Screen Interactive Story Viewer Modal */}
      {activeStory &&
        activeIndex !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.stories.storyOf(activeStory.author)}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] h-[100dvh] w-full bg-black flex items-center justify-center sm:p-4 select-none"
          >
            {/* Desktop Left Arrow */}
            {activeIndex > 0 && (
              <button
                type="button"
                onClick={goToPrevStory}
                aria-label={t.stories.prevStory}
                className="hidden sm:flex mr-4 min-h-[48px] min-w-[48px] rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <div
              ref={storyStageRef}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button, input, form, a')) return;
                pressInfoRef.current = {
                  startTime: performance.now(),
                  startX: e.clientX,
                  startY: e.clientY,
                  pointerId: e.pointerId,
                };
                setIsHoldingPause(true);
              }}
              onPointerUp={(e) => {
                const press = pressInfoRef.current;
                pressInfoRef.current = null;
                setIsHoldingPause(false);
                if (!press) return;

                const duration = performance.now() - press.startTime;
                const moveDist = Math.hypot(e.clientX - press.startX, e.clientY - press.startY);
                if (duration < 250 && moveDist < 12 && storyStageRef.current) {
                  const rect = storyStageRef.current.getBoundingClientRect();
                  const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
                  if (relX < 0.35) {
                    goToPrevStory();
                  } else {
                    goToNextStory();
                  }
                }
              }}
              onPointerCancel={() => {
                pressInfoRef.current = null;
                setIsHoldingPause(false);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="relative w-full h-[100dvh] sm:max-w-[420px] sm:h-[min(92dvh,800px)] bg-black sm:rounded-3xl overflow-hidden shadow-2xl sm:border sm:border-white/15 touch-manipulation"
            >
              {/* Segmented 5s Progress Bars */}
              <div className="absolute top-3 left-3 right-3 z-30 flex gap-1.5 pointer-events-none">
                {stories.map((s, idx) => {
                  const fillPct =
                    idx < activeIndex ? 100 : idx === activeIndex ? storyProgress : 0;
                  return (
                    <div
                      key={s.id}
                      className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden"
                    >
                      <div
                        className="h-full bg-white rounded-full"
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Top Creator Header & Pause/Close Controls */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                className="absolute top-6 left-3 right-3 z-30 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    const author = activeStory.author;
                    setActiveIndex(null);
                    onOpenUserProfile?.(author);
                  }}
                  aria-label={t.userProfile.viewProfileAria(activeStory.author)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm border border-white/60 shrink-0 ${getAvatarColor(
                      activeStory.author
                    )}`}
                  >
                    {getInitial(activeStory.author)}
                  </div>
                  <div className="min-w-0 text-white">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold truncate group-hover:underline drop-shadow-xs">
                        {activeStory.author}
                      </p>
                      {isViewerPaused && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/85">
                          <Pause className="w-3 h-3 fill-white" />
                          <span>{language === 'en' ? 'Paused' : 'रुका'}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-white/80 tabular-nums drop-shadow-xs">
                      {formatPostTimestamp(activeStory.createdAt, activeStory.time, language)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label={t.stories.closeStory}
                  className="min-h-[44px] min-w-[44px] rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Full-Screen Story Media Canvas */}
              <div className="relative h-full w-full bg-black overflow-hidden">
                {activeStory.mediaType === 'video' ? (
                  <>
                    {(() => {
                      const edits = activeStory.mediaEdits;
                      const crop = edits?.cropRect;
                      const hasCrop = Boolean(
                        crop &&
                          (crop.x > 0.01 || crop.y > 0.01 || crop.w < 0.99 || crop.h < 0.99)
                      );
                      const zoom = edits?.zoom ?? 1;
                      const panX = edits?.panX ?? 0;
                      const panY = edits?.panY ?? 0;
                      const hasTransform =
                        Boolean(edits?.rotation) ||
                        Boolean(edits?.flipped) ||
                        Math.abs(zoom - 1) > 0.01 ||
                        Math.abs(panX) > 0.5 ||
                        Math.abs(panY) > 0.5;
                      const transformValue = hasTransform
                        ? `translate(${panX}%, ${panY}%) rotate(${edits?.rotation ?? 0}deg) scaleX(${
                            edits?.flipped ? -1 : 1
                          }) scale(${zoom})`
                        : undefined;
                      const viewportStyle =
                        hasCrop && crop
                          ? {
                              left: `${-(crop.x / Math.max(0.05, crop.w)) * 100}%`,
                              top: `${-(crop.y / Math.max(0.05, crop.h)) * 100}%`,
                              width: `${(1 / Math.max(0.05, crop.w)) * 100}%`,
                              height: `${(1 / Math.max(0.05, crop.h)) * 100}%`,
                            }
                          : { left: '0%', top: '0%', width: '100%', height: '100%' };

                      return (
                        <div style={viewportStyle} className="absolute overflow-hidden">
                          {edits?.blurFill && (
                            <PersistentStoryVideo
                              src={activeStory.image}
                              localMediaId={activeStory.localMediaId}
                              posterUrl={activeStory.posterUrl}
                              muted
                              loop
                              autoPlay
                              playsInline
                              ariaHidden
                              className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-75"
                            />
                          )}
                          <PersistentStoryVideo
                            ref={storyVideoRef}
                            src={activeStory.image}
                            localMediaId={activeStory.localMediaId}
                            posterUrl={activeStory.posterUrl}
                            autoPlay
                            loop
                            playsInline
                            muted={
                              Boolean(edits?.originalMuted) ||
                              edits?.originalVolume === 0
                            }
                            onLoadedMetadata={(e) => {
                              const v = e.currentTarget;
                              v.playbackRate = edits?.playbackRate ?? 1;
                              v.volume = Math.max(
                                0,
                                Math.min(1, (edits?.originalVolume ?? 100) / 100)
                              );
                              if (edits?.trimStart && edits.trimStart > 0) {
                                v.currentTime = edits.trimStart;
                              }
                            }}
                            onTimeUpdate={(e) => {
                              const v = e.currentTarget;
                              const tStart = edits?.trimStart ?? 0;
                              const tEnd = edits?.trimEnd ?? 0;
                              if (tStart > 0 && v.currentTime < tStart - 0.08) {
                                v.currentTime = tStart;
                              } else if (tEnd > tStart && v.currentTime >= tEnd - 0.05) {
                                v.currentTime = tStart;
                              }
                            }}
                            style={{
                              filter: edits?.cssFilter,
                              transform: transformValue,
                            }}
                            className={`relative w-full h-full ${
                              edits?.blurFill ? 'object-contain' : 'object-cover'
                            }`}
                          />
                        </div>
                      );
                    })()}
                    {(() => {
                      const storyMusicSrc = getMusicTrackAudioUrl(
                        activeStory.mediaEdits?.musicTrackId,
                        activeStory.mediaEdits?.customMusicUrl
                      );
                      if (!storyMusicSrc) return null;
                      return (
                        <audio
                          src={storyMusicSrc}
                          autoPlay
                          loop
                          ref={(audioEl) => {
                            storyAudioRef.current = audioEl;
                            if (audioEl) {
                              audioEl.volume = Math.max(
                                0,
                                Math.min(1, (activeStory.mediaEdits?.musicVolume ?? 65) / 100)
                              );
                            }
                          }}
                        />
                      );
                    })()}
                    {activeStory.mediaEdits?.vignette ? (
                      <div
                        aria-hidden="true"
                        style={{
                          background: `radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(0,0,0,${
                            (activeStory.mediaEdits.vignette / 100) * 0.85
                          }) 100%)`,
                        }}
                        className="pointer-events-none absolute inset-0"
                      />
                    ) : null}
                    {activeStory.mediaEdits?.overlayDataUrl && (
                      <img
                        src={activeStory.mediaEdits.overlayDataUrl}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full object-contain"
                      />
                    )}
                  </>
                ) : (
                  <ResilientImage
                    src={activeStory.image}
                    alt={activeStory.caption}
                    variant="full"
                    localMediaId={activeStory.localMediaId}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                )}

                {/* Contrast Scrims */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/55" />

                {/* Floating Emoji Feedback Burst */}
                {floatingEmoji && (
                  <div
                    key={floatingEmoji.id}
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-32 inset-x-0 z-30 flex justify-center"
                  >
                    <span className="animate-story-emoji-float text-5xl drop-shadow-xl">
                      {floatingEmoji.emoji}
                    </span>
                  </div>
                )}

                {/* Caption Overlay */}
                <div
                  className={`pointer-events-none absolute left-4 right-4 z-20 text-white ${
                    onReplyStory ? 'bottom-28' : 'bottom-6'
                  }`}
                >
                  <p className="text-sm sm:text-[15px] font-medium leading-relaxed drop-shadow-sm">
                    {activeStory.caption}
                  </p>
                </div>

                {replyToast && (
                  <div
                    role="status"
                    className="pointer-events-none absolute bottom-32 left-4 right-4 z-30 px-3 py-1.5 rounded-xl bg-emerald-600/95 text-white text-xs font-semibold text-center shadow-lg"
                  >
                    {replyToast}
                  </div>
                )}

                {/* Bottom Quick Reactions + "Send message..." DM Reply Bar */}
                {onReplyStory && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    className="absolute bottom-0 inset-x-0 z-30 px-3 pt-2 pb-3.5 space-y-2 bg-gradient-to-t from-black/90 via-black/60 to-transparent"
                  >
                    <div className="flex items-center justify-center gap-2.5">
                      {QUICK_STORY_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => sendStoryReply(emoji, undefined, emoji)}
                          aria-label={`React ${emoji} to ${activeStory.author}'s story`}
                          className="min-h-[40px] min-w-[44px] px-2.5 rounded-full bg-white/15 hover:bg-white/25 active:scale-125 backdrop-blur-md border border-white/20 text-xl leading-none flex items-center justify-center transition-transform cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendStoryReply(replyText);
                      }}
                      className="flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0 flex items-center gap-1 bg-white/15 backdrop-blur-md border border-white/25 rounded-full px-3">
                        <input
                          ref={replyInputRef}
                          type="text"
                          value={replyText}
                          onFocus={() => setIsReplyFocused(true)}
                          onBlur={() => setIsReplyFocused(false)}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder={
                            language === 'en' ? 'Send message...' : 'संदेश भेजें...'
                          }
                          aria-label={t.stories.replyAria}
                          className="flex-1 min-w-0 min-h-[42px] px-1 py-1.5 bg-transparent text-sm text-white placeholder:text-white/75 focus:outline-none"
                        />
                        <EmojiGifPicker
                          placement="top"
                          align="right"
                          darkSurface
                          compactButton
                          targetInputRef={replyInputRef}
                          onSelectEmoji={(emoji) =>
                            insertTextAtCursor(
                              replyInputRef.current,
                              replyText,
                              emoji,
                              setReplyText
                            )
                          }
                          onSelectAttachment={(attachment) =>
                            sendStoryReply(replyText, attachment)
                          }
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={!replyText.trim()}
                        aria-label={t.common.send}
                        className="min-h-[42px] min-w-[42px] rounded-full btn-royal-glow bg-[#1877F2] disabled:bg-white/20 disabled:text-white/50 text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Right Arrow */}
            {activeIndex < stories.length - 1 && (
              <button
                type="button"
                onClick={goToNextStory}
                aria-label={t.stories.nextStory}
                className="hidden sm:flex ml-4 min-h-[48px] min-w-[48px] rounded-full bg-white/15 hover:bg-white/25 text-white items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>,
          document.body
        )}

      {/* Create Story Modal */}
      {isCreating &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.stories.addStoryTitle}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          >
            <div
              onClick={() => setIsCreating(false)}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <div data-story-composer="true" className="relative z-10 w-full max-w-md bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.stories.addStoryTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  aria-label={t.common.close}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div className="relative aspect-[9/16] w-56 max-h-[340px] mx-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-[#242429] bg-slate-900 flex items-center justify-center shadow-md">
                  {storyMediaType === 'video' ? (
                    <video
                      src={previewImage}
                      muted
                      playsInline
                      className="absolute inset-0 w-full h-full object-cover scale-125 blur-xl opacity-55 pointer-events-none"
                    />
                  ) : (
                    <img
                      src={previewImage}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover scale-125 blur-xl opacity-55 pointer-events-none"
                    />
                  )}
                  {storyMediaType === 'video' ? (
                    <video
                      src={previewImage}
                      controls
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="relative z-10 w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={previewImage}
                      alt={t.stories.previewAlt}
                      className="relative z-10 w-full h-full object-contain"
                    />
                  )}
                  <div className="absolute z-20 bottom-3 right-3 left-3 flex items-center justify-center gap-2 flex-wrap">
                    {onOpenCameraForStory && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreating(false);
                          onOpenCameraForStory();
                        }}
                        className="min-h-[40px] px-3 py-2 rounded-xl btn-royal-glow text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{t.common.camera}</span>
                      </button>
                    )}
                    {onOpenProEditor && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenProEditor({
                            source: 'story',
                            mediaUrl: previewImage,
                            mediaFile: storyFile,
                            mediaType: storyMediaType,
                            caption,
                            mediaEdits: storyMediaEdits,
                            onApplyEdits: (updated) => {
                              if (
                                previewImage.startsWith('blob:') &&
                                updated.mediaUrl !== previewImage
                              ) {
                                URL.revokeObjectURL(previewImage);
                              }
                              setPreviewImage(updated.mediaUrl);
                              if (updated.mediaFile !== undefined) {
                                setStoryFile(updated.mediaFile);
                              }
                              if (updated.mediaType) {
                                setStoryMediaType(updated.mediaType);
                              }
                              if (updated.mediaEdits !== undefined) {
                                setStoryMediaEdits(updated.mediaEdits);
                              }
                              if (updated.caption !== undefined) {
                                setCaption(updated.caption);
                              }
                              if (updated.posterUrl) {
                                setStoryPosterUrl(updated.posterUrl);
                              }
                            },
                          })
                        }
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF9933]" />
                        <span>{t.common.edit}</span>
                      </button>
                    )}
                    <label className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/95 dark:bg-[#111113]/95 text-slate-900 dark:text-[#E4E6EB] text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer">
                      <ImagePlus className="w-4 h-4 text-[#1877F2]" />
                      <span>{t.common.gallery}</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={GALLERY_ACCEPT}
                        disabled={isUploading}
                        data-no-studio-editor="true" onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="storyCaption"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1.5"
                  >
                    {t.stories.captionLabel}
                  </label>
                  <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl px-2.5 focus-within:ring-2 focus-within:ring-[#1877F2]/30 focus-within:border-[#1877F2]">
                    <input
                      ref={captionInputRef}
                      id="storyCaption"
                      type="text"
                      value={caption}
                      disabled={isUploading}
                      onChange={(e) => {
                        setCaption(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={t.stories.captionPlaceholder}
                      className="flex-1 min-w-0 min-h-[44px] px-1.5 py-2 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none"
                    />
                    <EmojiGifPicker
                      placement="top"
                      align="right"
                      compactButton
                      targetInputRef={captionInputRef}
                      onSelectEmoji={(emoji) =>
                        insertTextAtCursor(
                          captionInputRef.current,
                          caption,
                          emoji,
                          (next) => {
                            setCaption(next);
                            if (error) setError(null);
                          }
                        )
                      }
                    />
                  </div>
                </div>

                {isUploading && (
                  <div className="space-y-1.5" role="status" aria-live="polite">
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

                {error && (
                  <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => setIsCreating(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] disabled:opacity-50 text-slate-700 dark:text-[#E4E6EB] text-sm font-semibold cursor-pointer"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className="min-h-[44px] px-5 py-2 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isUploading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isUploading
                        ? t.composer.uploadingStatus(uploadProgress)
                        : t.stories.shareStoryBtn}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      <></>
    </>
  );
}
