import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  BarChart2,
  Check,
  ChevronDown,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Smile,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { COMMUNITY_SUGGESTED_PROFILES } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Friend,
  FuturePostPrivacy,
  MediaAttachment,
  MediaVisualEdits,
  PostFeeling,
  PostMediaItem,
  ProEditorMediaSlot,
} from '../types';
import {
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  isSupportedImageFile,
  isSupportedVideoFile,
} from '../utils/cameraStream';
import {
  blobToDataUrl,
  compressImageToDataUrl,
  persistMediaAsset,
} from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';
import { EmojiGifPicker, MediaAttachmentPreview, insertTextAtCursor } from './EmojiGifPicker';
import { UserAvatar } from './UserAvatar';

export interface PostBackgroundPreset {
  id: string;
  label: string;
  gradientClass: string;
  swatchStyle: string;
}

export const POST_BACKGROUND_PRESETS: PostBackgroundPreset[] = [
  {
    id: 'royal_blue',
    label: 'Royal Blue',
    gradientClass: 'from-[#1877F2] via-blue-600 to-indigo-700',
    swatchStyle: 'linear-gradient(135deg, #1877F2 0%, #2563EB 50%, #4338CA 100%)',
  },
  {
    id: 'saffron_sunset',
    label: 'Saffron Sunset',
    gradientClass: 'from-[#FF9933] via-orange-500 to-rose-600',
    swatchStyle: 'linear-gradient(135deg, #FF9933 0%, #F97316 50%, #E11D48 100%)',
  },
  {
    id: 'emerald_pride',
    label: 'Emerald Pride',
    gradientClass: 'from-emerald-500 via-[#138808] to-teal-700',
    swatchStyle: 'linear-gradient(135deg, #10B981 0%, #138808 55%, #0F766E 100%)',
  },
  {
    id: 'purple_velvet',
    label: 'Purple Velvet',
    gradientClass: 'from-purple-600 via-fuchsia-600 to-pink-600',
    swatchStyle: 'linear-gradient(135deg, #9333EA 0%, #C026D3 50%, #DB2777 100%)',
  },
  {
    id: 'crimson_berry',
    label: 'Crimson Berry',
    gradientClass: 'from-rose-600 via-red-500 to-orange-500',
    swatchStyle: 'linear-gradient(135deg, #E11D48 0%, #EF4444 50%, #F97316 100%)',
  },
  {
    id: 'ocean_breeze',
    label: 'Ocean Breeze',
    gradientClass: 'from-cyan-500 via-sky-500 to-blue-600',
    swatchStyle: 'linear-gradient(135deg, #06B6D4 0%, #0EA5E9 50%, #2563EB 100%)',
  },
  {
    id: 'golden_festive',
    label: 'Golden Festive',
    gradientClass: 'from-amber-400 via-orange-500 to-yellow-600',
    swatchStyle: 'linear-gradient(135deg, #FBBF24 0%, #F97316 55%, #CA8A04 100%)',
  },
  {
    id: 'midnight_obsidian',
    label: 'Midnight Obsidian',
    gradientClass: 'from-slate-900 via-zinc-800 to-indigo-950',
    swatchStyle: 'linear-gradient(135deg, #0F172A 0%, #27272A 50%, #1E1B4B 100%)',
  },
];

const FEELING_ACTIVITY_PRESETS: PostFeeling[] = [
  { emoji: '😊', label: 'Feeling Happy' },
  { emoji: '🎉', label: 'Celebrating' },
  { emoji: '☕', label: 'Drinking Chai' },
  { emoji: '✈️', label: 'Traveling' },
  { emoji: '🙏', label: 'Feeling Blessed' },
  { emoji: '🎧', label: 'Listening to Music' },
  { emoji: '🏏', label: 'Watching Cricket' },
  { emoji: '🍛', label: 'Eating Biryani' },
  { emoji: '💪', label: 'Feeling Motivated' },
  { emoji: '❤️', label: 'Feeling Loved' },
  { emoji: '📸', label: 'Capturing Moments' },
  { emoji: '💼', label: 'Working Hard' },
];

const LOCATION_PRESETS: string[] = [
  'Banke Bazar, Bihar',
  'Patna, Bihar',
  'Gaya, Bihar',
  'New Delhi, Delhi',
  'Mumbai, Maharashtra',
  'Lucknow, Uttar Pradesh',
  'Bengaluru, Karnataka',
  'Kolkata, West Bengal',
  'Jaipur, Rajasthan',
  'Hyderabad, Telangana',
];

const PRIVACY_OPTIONS: {
  id: FuturePostPrivacy;
  emoji: string;
  label: string;
  desc: string;
}[] = [
  {
    id: 'public',
    emoji: '🌍',
    label: 'Public',
    desc: 'Anyone on or off Social India',
  },
  {
    id: 'friends',
    emoji: '👥',
    label: 'Followers',
    desc: 'Your friends & followers',
  },
  {
    id: 'only_me',
    emoji: '🔒',
    label: 'Only Me',
    desc: 'Only you can see this post',
  },
];

export interface CreatePostExtraMeta {
  privacy?: FuturePostPrivacy;
  backgroundGradient?: string;
  feeling?: PostFeeling;
  taggedFriends?: string[];
  location?: string;
  mediaGallery?: PostMediaItem[];
}

interface ComposerMediaItem {
  id: string;
  previewUrl: string;
  rawUrl: string;
  file: Blob | File;
  mediaType: 'image' | 'video';
  mediaEdits?: MediaVisualEdits;
}

interface CreatePostModalProps {
  isOpen: boolean;
  userName: string;
  userAvatarUrl?: string | null;
  userCity?: string;
  defaultPrivacy?: FuturePostPrivacy;
  friends: Friend[];
  onClose: () => void;
  onCreatePost: (
    text: string,
    mediaUrl: string | null,
    mediaType: 'image' | 'video',
    attachment?: MediaAttachment,
    mediaMeta?: {
      localMediaId?: string;
      posterUrl?: string;
      mediaEdits?: MediaVisualEdits;
    },
    extraMeta?: CreatePostExtraMeta
  ) => void;
  onAddStory?: (
    caption: string,
    image: string,
    mediaType?: 'image' | 'video',
    mediaEdits?: MediaVisualEdits,
    mediaMeta?: { localMediaId?: string; posterUrl?: string }
  ) => void;
  onShowToast?: (message: string) => void;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
}

type ActiveAddonPanel = 'none' | 'poll' | 'feeling' | 'tag' | 'location';

export function CreatePostModal({
  isOpen,
  userName,
  userAvatarUrl,
  userCity,
  defaultPrivacy = 'public',
  friends,
  onClose,
  onCreatePost,
  onOpenProEditor,
}: CreatePostModalProps) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [privacy, setPrivacy] = useState<FuturePostPrivacy>(defaultPrivacy);
  const [isPrivacyMenuOpen, setIsPrivacyMenuOpen] = useState(false);
  const [backgroundGradient, setBackgroundGradient] = useState<string | null>(null);

  // Media attachment state (supports multiple photos or video selection)
  const [mediaItems, setMediaItems] = useState<ComposerMediaItem[]>([]);

  // 3D Sticker / 3D GIF attachment state
  const [selectedAttachment, setSelectedAttachment] = useState<MediaAttachment | null>(null);

  // Poll state
  const [isPollEnabled, setIsPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  // Metadata state (Feeling / Tag Friends / Check-in Location)
  const [feeling, setFeeling] = useState<PostFeeling | null>(null);
  const [customFeelingInput, setCustomFeelingInput] = useState('');
  const [taggedFriends, setTaggedFriends] = useState<string[]>([]);
  const [friendSearchQuery, setFriendSearchQuery] = useState('');
  const [location, setLocation] = useState('');
  const [locationSearchQuery, setLocationSearchQuery] = useState('');

  // Sub-panel & upload state
  const [activePanel, setActivePanel] = useState<ActiveAddonPanel>('none');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const privacyDropdownRef = useRef<HTMLDivElement | null>(null);

  const readFileAsDataUrl = (blob: Blob): Promise<string | null> =>
    new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = () => {
          resolve(typeof reader.result === 'string' ? reader.result : null);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      } catch {
        resolve(null);
      }
    });

  const revokeItemUrls = (item: ComposerMediaItem, skipUrls?: Set<string>) => {
    if (item.previewUrl.startsWith('blob:') && !skipUrls?.has(item.previewUrl)) {
      URL.revokeObjectURL(item.previewUrl);
    }
    if (
      item.rawUrl.startsWith('blob:') &&
      item.rawUrl !== item.previewUrl &&
      !skipUrls?.has(item.rawUrl)
    ) {
      URL.revokeObjectURL(item.rawUrl);
    }
  };

  const resetComposerState = (skipUrls?: Set<string>) => {
    mediaItems.forEach((item) => revokeItemUrls(item, skipUrls));
    setText('');
    setPrivacy(defaultPrivacy);
    setIsPrivacyMenuOpen(false);
    setBackgroundGradient(null);
    setMediaItems([]);
    setSelectedAttachment(null);
    setIsPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setFeeling(null);
    setCustomFeelingInput('');
    setTaggedFriends([]);
    setFriendSearchQuery('');
    setLocation('');
    setLocationSearchQuery('');
    setActivePanel('none');
    setErrorMsg(null);
    setIsUploading(false);
    setUploadProgress(0);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  useEffect(() => {
    if (!isOpen) return;
    setPrivacy(defaultPrivacy);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 80);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || isUploading) return;
      if (isPrivacyMenuOpen) {
        setIsPrivacyMenuOpen(false);
        return;
      }
      if (activePanel !== 'none') {
        setActivePanel('none');
        return;
      }
      onClose();
    };

    window.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, defaultPrivacy, isUploading, isPrivacyMenuOpen, activePanel, onClose]);


  const friendCandidates = useMemo(() => {
    const names = new Map<string, { name: string; city?: string; isFriend: boolean }>();
    for (const f of friends) {
      if (f.name && f.name !== userName) {
        names.set(f.name, { name: f.name, city: f.city, isFriend: Boolean(f.added) });
      }
    }
    for (const p of COMMUNITY_SUGGESTED_PROFILES) {
      if (p.name && p.name !== userName && !names.has(p.name)) {
        names.set(p.name, { name: p.name, city: p.city, isFriend: false });
      }
    }
    const q = friendSearchQuery.trim().toLowerCase();
    return Array.from(names.values()).filter((item) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.city ?? '').toLowerCase().includes(q)
      );
    });
  }, [friends, userName, friendSearchQuery]);

  const filteredLocations = useMemo(() => {
    const base = new Set<string>();
    if (userCity && userCity.trim()) {
      base.add(userCity.trim());
    }
    for (const loc of LOCATION_PRESETS) {
      base.add(loc);
    }
    const list = Array.from(base);
    const q = locationSearchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((loc) => loc.toLowerCase().includes(q));
  }, [userCity, locationSearchQuery]);

  const hasMediaOrPollAttached =
    mediaItems.length > 0 ||
    selectedAttachment !== null ||
    isPollEnabled;

  const validPollOptions = useMemo(
    () => pollOptions.map((opt) => opt.trim()).filter(Boolean),
    [pollOptions]
  );

  const isPollValid =
    !isPollEnabled ||
    (validPollOptions.length >= 2 &&
      (pollQuestion.trim().length > 0 || text.trim().length > 0));

  const canSubmit = useMemo(() => {
    if (isUploading) return false;
    if (isPollEnabled) return isPollValid;
    return (
      text.trim().length > 0 ||
      mediaItems.length > 0 ||
      selectedAttachment !== null ||
      feeling !== null ||
      location.trim().length > 0 ||
      taggedFriends.length > 0
    );
  }, [
    isUploading,
    isPollEnabled,
    isPollValid,
    text,
    mediaItems.length,
    selectedAttachment,
    feeling,
    location,
    taggedFriends.length,
  ]);

  if (!isOpen || typeof document === 'undefined') return null;

  const activePrivacyMeta =
    PRIVACY_OPTIONS.find((opt) => opt.id === privacy) ?? PRIVACY_OPTIONS[0];

  const handleCloseModal = () => {
    if (isUploading) return;
    resetComposerState();
    onClose();
  };

  const handleGalleryFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const added: ComposerMediaItem[] = [];
    let firstError: string | null = null;

    for (let idx = 0; idx < files.length; idx += 1) {
      const file = files[idx];
      const isVideo = isSupportedVideoFile(file) || file.type.startsWith('video/');
      const isImage = !isVideo && (isSupportedImageFile(file) || file.type.startsWith('image/'));

      if (isVideo) {
        if (file.size > MAX_VIDEO_BYTES) {
          firstError = firstError ?? t.composer.videoTooLarge;
          continue;
        }
        const url = URL.createObjectURL(file);
        added.push({
          id: `media-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          previewUrl: url,
          rawUrl: url,
          file,
          mediaType: 'video',
        });
      } else if (isImage) {
        if (file.size > MAX_IMAGE_BYTES) {
          firstError = firstError ?? t.common.photoTooLarge;
          continue;
        }
        const url = URL.createObjectURL(file);
        added.push({
          id: `media-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          previewUrl: url,
          rawUrl: url,
          file,
          mediaType: 'image',
        });
      } else {
        firstError = firstError ?? t.composer.unsupportedFormat;
      }
    }

    if (added.length > 0) {
      setErrorMsg(firstError);
      setBackgroundGradient(null);
      setSelectedAttachment(null);
      setIsPollEnabled(false);
      setMediaItems((prev) => [...prev, ...added].slice(0, 10));
    } else if (firstError) {
      setErrorMsg(firstError);
    }

    e.target.value = '';
  };

  const handleRemoveMediaItem = (id: string) => {
    setMediaItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeItemUrls(target);
      return prev.filter((item) => item.id !== id);
    });
    setErrorMsg(null);
  };

  const handleClearAllMedia = () => {
    mediaItems.forEach((item) => revokeItemUrls(item));
    setMediaItems([]);
    setErrorMsg(null);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const handleOpenProEditorForItem = (item: ComposerMediaItem) => {
    if (!onOpenProEditor) return;
    onOpenProEditor({
      source: 'post',
      mediaUrl: item.previewUrl,
      mediaFile: item.file,
      mediaType: item.mediaType,
      caption: text,
      mediaEdits: item.mediaEdits,
      onApplyEdits: (updated) => {
        setMediaItems((prev) =>
          prev.map((curr) => {
            if (curr.id !== item.id) return curr;
            if (
              curr.previewUrl.startsWith('blob:') &&
              curr.previewUrl !== updated.mediaUrl
            ) {
              URL.revokeObjectURL(curr.previewUrl);
            }
            return {
              ...curr,
              previewUrl: updated.mediaUrl,
              rawUrl: updated.mediaUrl,
              file: updated.mediaFile ?? curr.file,
              mediaType: updated.mediaType ?? curr.mediaType,
              mediaEdits: updated.mediaEdits ?? curr.mediaEdits,
            };
          })
        );
        if (updated.caption && !text.trim()) {
          setText(updated.caption);
        }
      },
    });
  };

  const handleToggleTaggedFriend = (name: string) => {
    setTaggedFriends((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleInsertEmoji = (emoji: string) => {
    insertTextAtCursor(textareaRef.current, text, emoji, setText);
  };

  const handleSubmitPost = async () => {
    if (!canSubmit || isUploading) return;
    setErrorMsg(null);

    if (isPollEnabled && !isPollValid) {
      setErrorMsg('Please enter a poll question and at least 2 options.');
      return;
    }

    const trimmedText = text.trim();
    const extraMeta: CreatePostExtraMeta = {
      privacy,
      backgroundGradient:
        !hasMediaOrPollAttached && backgroundGradient ? backgroundGradient : undefined,
      feeling: feeling ?? undefined,
      taggedFriends: taggedFriends.length > 0 ? taggedFriends : undefined,
      location: location.trim() ? location.trim() : undefined,
    };

    const pollAttachment: MediaAttachment | undefined = isPollEnabled
      ? {
          type: 'poll',
          pollQuestion: pollQuestion.trim() || trimmedText || 'Poll',
          pollOptions: validPollOptions.map((optText, idx) => ({
            id: `opt-${Date.now()}-${idx}`,
            text: optText,
            votes: 0,
          })),
        }
      : selectedAttachment ?? undefined;

    if (mediaItems.length > 0) {
      setIsUploading(true);
      setUploadProgress(0);
      try {
        const persistedGallery: PostMediaItem[] = [];
        const total = mediaItems.length;

        for (let idx = 0; idx < total; idx += 1) {
          const item = mediaItems[idx];
          try {
            const persisted = await persistMediaAsset(
              item.file,
              item.mediaType,
              (itemPct) => {
                const overall = Math.min(
                  100,
                  Math.max(0, Math.round(((idx + itemPct / 100) / total) * 100))
                );
                setUploadProgress(overall);
              }
            );
            persistedGallery.push({
              url: persisted.url,
              mediaType: persisted.mediaType,
              localMediaId: persisted.localMediaId || undefined,
              posterUrl: persisted.posterUrl,
              mediaEdits: item.mediaEdits,
            });
          } catch (itemErr) {
            if (itemErr instanceof MediaUploadError && itemErr.code === 'ABORTED') {
              throw itemErr;
            }
            let fallbackDataUrl: string | null = null;
            if (item.mediaType === 'image') {
              const compressed = await compressImageToDataUrl(item.file).catch(() => null);
              fallbackDataUrl = compressed?.dataUrl ?? (await readFileAsDataUrl(item.file));
            } else {
              fallbackDataUrl = await blobToDataUrl(item.file).catch(() => null);
            }
            if (!fallbackDataUrl) {
              throw itemErr;
            }
            setUploadProgress(Math.round(((idx + 1) / total) * 100));
            persistedGallery.push({
              url: fallbackDataUrl,
              mediaType: item.mediaType,
              mediaEdits: item.mediaEdits,
            });
          }
        }

        const primaryVideo = persistedGallery.find((m) => m.mediaType === 'video');
        const primaryItem = primaryVideo ?? persistedGallery[0];

        onCreatePost(
          trimmedText,
          primaryItem?.url ?? null,
          primaryItem?.mediaType ?? 'image',
          pollAttachment,
          primaryItem
            ? {
                localMediaId: primaryItem.localMediaId,
                posterUrl: primaryItem.posterUrl,
                mediaEdits: primaryItem.mediaEdits,
              }
            : undefined,
          {
            ...extraMeta,
            mediaGallery: persistedGallery.length > 1 ? persistedGallery : undefined,
          }
        );
        resetComposerState();
        onClose();
      } catch (err) {
        if (err instanceof MediaUploadError) {
          if (err.code === 'UNSUPPORTED_FORMAT') {
            setErrorMsg(t.composer.unsupportedFormat);
          } else if (err.code === 'FILE_TOO_LARGE') {
            setErrorMsg(t.common.photoTooLarge);
          } else {
            setErrorMsg(err.message || t.composer.uploadError);
          }
        } else {
          setErrorMsg(t.composer.uploadError);
        }
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
      return;
    }

    onCreatePost(
      trimmedText,
      null,
      'image',
      pollAttachment,
      undefined,
      extraMeta
    );
    resetComposerState();
    onClose();
  };

  return createPortal(
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create Post"
        data-no-tab-swipe="true"
        className="fixed inset-0 z-50 bg-white dark:bg-zinc-950 flex flex-col overflow-hidden"
      >
        {/* Top Bar: ← Back | Create Post | Post */}
        <header className="shrink-0 h-14 px-3 sm:px-5 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              disabled={isUploading}
              onClick={handleCloseModal}
              aria-label="Back"
              className="min-h-[40px] min-w-[40px] rounded-full text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900 disabled:opacity-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              Create Post
            </h1>
          </div>

          <button
            type="button"
            disabled={!canSubmit || isUploading}
            onClick={handleSubmitPost}
            className="min-h-[38px] px-5 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-opacity"
          >
            {isUploading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
            <span>{isUploading ? `${uploadProgress}%` : 'Post'}</span>
          </button>
        </header>

        {/* Scrollable Composer Canvas */}
        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          <div className="max-w-2xl mx-auto space-y-4 pb-8">
            {/* User Avatar, Name, Context Summary & Interactive Privacy Pill */}
            <div className="flex items-start gap-3">
              <UserAvatar name={userName} avatarUrl={userAvatarUrl} sizeClass="w-11 h-11" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[15px] font-bold text-slate-900 dark:text-white leading-snug break-words">
                  <span>{userName}</span>
                  {feeling && (
                    <span className="font-normal text-slate-600 dark:text-zinc-300">
                      {' '}
                      is {feeling.emoji}{' '}
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {feeling.label}
                      </span>
                    </span>
                  )}
                  {taggedFriends.length > 0 && (
                    <span className="font-normal text-slate-600 dark:text-zinc-300">
                      {' '}
                      with{' '}
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {taggedFriends.length === 1
                          ? taggedFriends[0]
                          : `${taggedFriends[0]} & ${taggedFriends.length - 1} ${
                              taggedFriends.length - 1 === 1 ? 'other' : 'others'
                            }`}
                      </span>
                    </span>
                  )}
                  {location.trim() && (
                    <span className="font-normal text-slate-600 dark:text-zinc-300">
                      {' '}
                      at{' '}
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {location.trim()}
                      </span>
                    </span>
                  )}
                </p>

                {/* Privacy Selector Pill */}
                <div
                  ref={privacyDropdownRef}
                  className={`relative inline-block ${isPrivacyMenuOpen ? 'z-50' : ''}`}
                >
                  {isPrivacyMenuOpen && (
                    <div
                      aria-hidden="true"
                      data-overlay-backdrop="true"
                      data-no-tab-swipe="true"
                      onMouseDown={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsPrivacyMenuOpen(false);
                      }}
                      className="fixed inset-0 z-40 bg-transparent"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setIsPrivacyMenuOpen((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={isPrivacyMenuOpen}
                    className="relative z-50 min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-800 text-xs font-bold text-slate-700 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span aria-hidden="true">{activePrivacyMeta.emoji}</span>
                    <span>{activePrivacyMeta.label}</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                  </button>

                  {isPrivacyMenuOpen && (
                    <div
                      role="listbox"
                      aria-label="Post privacy"
                      data-overlay-popup="true"
                      className="absolute left-0 top-full mt-1.5 z-50 w-64 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 shadow-xl p-1.5 space-y-1"
                    >
                      {PRIVACY_OPTIONS.map((opt) => {
                        const isSelected = privacy === opt.id;
                        const Icon =
                          opt.id === 'public'
                            ? Globe
                            : opt.id === 'friends'
                            ? Users
                            : Lock;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setPrivacy(opt.id);
                              setIsPrivacyMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#1877F2]/10 dark:bg-[#1877F2]/20 text-[#1877F2] dark:text-blue-400'
                                : 'hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0 text-sm">
                                <Icon className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-bold truncate">
                                  {opt.emoji} {opt.label}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                                  {opt.desc}
                                </p>
                              </div>
                            </div>
                            {isSelected && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Metadata Chips (Removable) */}
            {(feeling || taggedFriends.length > 0 || location.trim()) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {feeling && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <span>
                      {feeling.emoji} {feeling.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFeeling(null)}
                      aria-label="Remove feeling"
                      className="hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
                {taggedFriends.map((friendName) => (
                  <span
                    key={friendName}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 text-xs font-semibold text-blue-700 dark:text-blue-300"
                  >
                    <span>@{friendName}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleTaggedFriend(friendName)}
                      aria-label={`Remove tag ${friendName}`}
                      className="hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
                {location.trim() && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{location.trim()}</span>
                    <button
                      type="button"
                      onClick={() => setLocation('')}
                      aria-label="Remove location"
                      className="hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Large Text Area + Built-In 3D Emoji/Sticker Button */}
            <div
              className={`relative rounded-2xl transition-all ${
                !hasMediaOrPollAttached && backgroundGradient
                  ? `bg-gradient-to-br ${backgroundGradient} min-h-[210px] sm:min-h-[240px] p-5 sm:p-6 flex flex-col justify-center shadow-md`
                  : 'bg-slate-50/70 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 p-3 sm:p-4'
              }`}
            >
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={!hasMediaOrPollAttached && backgroundGradient ? 4 : 5}
                placeholder="What's on your mind? Use #hashtags or @mentions..."
                aria-label="What's on your mind?"
                className={`w-full bg-transparent resize-none focus:outline-none ${
                  !hasMediaOrPollAttached && backgroundGradient
                    ? 'text-white font-bold text-xl sm:text-2xl leading-snug text-center placeholder:text-white/75'
                    : 'text-base sm:text-lg leading-relaxed text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 min-h-[120px]'
                }`}
              />

              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-medium ${
                    !hasMediaOrPollAttached && backgroundGradient
                      ? 'text-white/80'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {text.length > 0 ? `${text.length} chars` : 'Tip: Add #hashtags or @mentions'}
                </span>

                <EmojiGifPicker
                  usePortal
                  placement="bottom"
                  align="right"
                  darkSurface={Boolean(!hasMediaOrPollAttached && backgroundGradient)}
                  targetInputRef={textareaRef}
                  onSelectEmoji={handleInsertEmoji}
                  onSelectAttachment={(attachment) => {
                    setBackgroundGradient(null);
                    setIsPollEnabled(false);
                    setSelectedAttachment(attachment);
                  }}
                />
              </div>
            </div>

            {/* 8 Vibrant Colored Gradient Background Swatches (when no media/poll attached) */}
            {!hasMediaOrPollAttached && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Background Colors
                </p>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setBackgroundGradient(null)}
                    aria-label="Default plain background"
                    title="Default background"
                    className={`w-9 h-9 rounded-xl shrink-0 border-2 bg-white dark:bg-zinc-900 text-xs font-extrabold text-slate-700 dark:text-zinc-200 flex items-center justify-center cursor-pointer transition-transform ${
                      backgroundGradient === null
                        ? 'border-[#1877F2] scale-105 shadow-sm'
                        : 'border-slate-200 dark:border-zinc-700 hover:scale-105'
                    }`}
                  >
                    Aa
                  </button>

                  {POST_BACKGROUND_PRESETS.map((preset) => {
                    const isSelected = backgroundGradient === preset.gradientClass;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setBackgroundGradient(preset.gradientClass)}
                        aria-label={preset.label}
                        title={preset.label}
                        style={{ background: preset.swatchStyle }}
                        className={`w-9 h-9 rounded-xl shrink-0 border-2 flex items-center justify-center cursor-pointer transition-transform ${
                          isSelected
                            ? 'border-slate-900 dark:border-white scale-110 shadow-md'
                            : 'border-white/70 dark:border-zinc-800 hover:scale-105'
                        }`}
                      >
                        {isSelected && <Check className="w-4 h-4 text-white drop-shadow" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Attached 3D Sticker / 3D GIF Preview */}
            {selectedAttachment && (
              <div className="flex items-center justify-start">
                <MediaAttachmentPreview
                  attachment={selectedAttachment}
                  onRemove={() => setSelectedAttachment(null)}
                />
              </div>
            )}

            {/* Attached Photo(s) / Video(s) Preview */}
            {mediaItems.length > 0 && (
              <div className="space-y-2.5">
                {mediaItems.length === 1 ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-black">
                    {mediaItems[0].mediaType === 'video' ? (
                      <video
                        src={mediaItems[0].previewUrl}
                        controls
                        playsInline
                        className="w-full max-h-80 object-contain bg-black"
                      />
                    ) : (
                      <img
                        src={mediaItems[0].previewUrl}
                        alt={t.composer.previewAlt}
                        className="w-full max-h-80 object-contain mx-auto"
                      />
                    )}

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-2">
                      {onOpenProEditor && (
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => handleOpenProEditorForItem(mediaItems[0])}
                          className="min-h-[36px] px-3 py-1.5 rounded-full bg-slate-900/85 hover:bg-slate-900 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF9933]" />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => handleRemoveMediaItem(mediaItems[0].id)}
                        aria-label="Remove media"
                        className="min-h-[36px] min-w-[36px] rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center cursor-pointer shadow-md"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {mediaItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-black"
                      >
                        {item.mediaType === 'video' ? (
                          <video
                            src={item.previewUrl}
                            controls
                            playsInline
                            className="w-full h-full object-cover bg-black"
                          />
                        ) : (
                          <img
                            src={item.previewUrl}
                            alt={`${t.composer.previewAlt} ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}

                        {onOpenProEditor && (
                          <button
                            type="button"
                            disabled={isUploading}
                            onClick={() => handleOpenProEditorForItem(item)}
                            aria-label={`Edit item ${idx + 1}`}
                            className="absolute top-2 left-2 min-h-[30px] px-2.5 py-1 rounded-full bg-slate-900/80 hover:bg-slate-900 border border-white/25 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3 h-3 text-[#FF9933]" />
                            <span>Edit</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => handleRemoveMediaItem(item.id)}
                          aria-label={`Remove item ${idx + 1}`}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center cursor-pointer shadow-md"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add more photos / video</span>
                  </button>

                  {mediaItems.length > 1 && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={handleClearAllMedia}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Clear all ({mediaItems.length})
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Inline Interactive Poll Builder */}
            {isPollEnabled && (
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-zinc-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <BarChart2 className="w-4 h-4" />
                    <span className="text-sm font-bold">Live Poll (2–4 options)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPollEnabled(false);
                      setPollQuestion('');
                      setPollOptions(['', '']);
                      if (activePanel === 'poll') setActivePanel('none');
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  maxLength={140}
                  placeholder="Ask your question (e.g., Best street food in Bihar?)..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                />

                <div className="space-y-2">
                  {pollOptions.map((optVal, idx) => (
                    <div key={`create-poll-opt-${idx}`} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={optVal}
                        onChange={(e) =>
                          setPollOptions((prev) =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        maxLength={60}
                        placeholder={`Option ${idx + 1}`}
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPollOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove option ${idx + 1}`}
                          className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-red-600 flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {pollOptions.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, ''])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-950 border border-emerald-300 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Option ({pollOptions.length}/4)</span>
                  </button>
                )}
              </div>
            )}

            {/* Expandable Feeling / Activity Panel */}
            {activePanel === 'feeling' && (
              <div className="rounded-2xl border border-amber-200 dark:border-zinc-800 bg-amber-50/40 dark:bg-zinc-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    😊 How are you feeling or what are you doing?
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePanel('none')}
                    aria-label="Close feeling picker"
                    className="w-7 h-7 rounded-lg hover:bg-slate-200/70 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FEELING_ACTIVITY_PRESETS.map((item) => {
                    const isSelected =
                      feeling?.label === item.label && feeling?.emoji === item.emoji;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setFeeling(isSelected ? null : item);
                          setActivePanel('none');
                        }}
                        className={`min-h-[38px] px-2.5 py-2 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300'
                            : 'bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <span className="text-base leading-none">{item.emoji}</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customFeelingInput}
                    onChange={(e) => setCustomFeelingInput(e.target.value)}
                    maxLength={40}
                    placeholder="Or type custom activity (e.g., Enjoying Litti Chokha)..."
                    className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    disabled={!customFeelingInput.trim()}
                    onClick={() => {
                      if (!customFeelingInput.trim()) return;
                      setFeeling({ emoji: '✨', label: customFeelingInput.trim() });
                      setCustomFeelingInput('');
                      setActivePanel('none');
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-amber-500 disabled:opacity-45 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Set
                  </button>
                </div>
              </div>
            )}

            {/* Expandable Tag Friends Panel */}
            {activePanel === 'tag' && (
              <div className="rounded-2xl border border-blue-200 dark:border-zinc-800 bg-blue-50/40 dark:bg-zinc-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    👥 Tag Friends & Followers
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePanel('none')}
                    aria-label="Close tag friends"
                    className="w-7 h-7 rounded-lg hover:bg-slate-200/70 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={friendSearchQuery}
                    onChange={(e) => setFriendSearchQuery(e.target.value)}
                    placeholder="Search friends or followers to tag..."
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1877F2]"
                  />
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {friendCandidates.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500 dark:text-zinc-400">
                      No matching friends found.
                    </p>
                  ) : (
                    friendCandidates.map((person) => {
                      const isTagged = taggedFriends.includes(person.name);
                      return (
                        <button
                          key={person.name}
                          type="button"
                          onClick={() => handleToggleTaggedFriend(person.name)}
                          className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            isTagged
                              ? 'bg-[#1877F2]/10 border-[#1877F2]/60 text-[#1877F2] dark:text-blue-400'
                              : 'bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <UserAvatar name={person.name} sizeClass="w-8 h-8" textClass="text-xs" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{person.name}</p>
                              {person.city && (
                                <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                                  {person.city}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              isTagged
                                ? 'bg-[#1877F2] border-[#1877F2] text-white'
                                : 'border-slate-300 dark:border-zinc-700'
                            }`}
                          >
                            {isTagged && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Expandable Check-in / Location Panel */}
            {activePanel === 'location' && (
              <div className="rounded-2xl border border-rose-200 dark:border-zinc-800 bg-rose-50/40 dark:bg-zinc-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    📍 Check-in / Location
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePanel('none')}
                    aria-label="Close location picker"
                    className="w-7 h-7 rounded-lg hover:bg-slate-200/70 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={locationSearchQuery}
                      onChange={(e) => setLocationSearchQuery(e.target.value)}
                      placeholder="Search city or type custom place..."
                      className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                  {locationSearchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setLocation(locationSearchQuery.trim());
                        setLocationSearchQuery('');
                        setActivePanel('none');
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      Use
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {filteredLocations.map((loc) => {
                    const isSelected = location === loc;
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => {
                          setLocation(isSelected ? '' : loc);
                          setActivePanel('none');
                        }}
                        className={`px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{loc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Upload Progress & Error Alert */}
            {isUploading && (
              <div className="space-y-1.5" role="status" aria-live="polite">
                <div className="flex items-center justify-between text-xs font-semibold text-[#1877F2]">
                  <span>Uploading media...</span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-[#1877F2] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900/60 text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* "Add to Your Post" Action List */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Add to your post
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                <label className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer">
                  <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    <span className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <ImagePlus className="w-5 h-5" />
                    </span>
                    <span>🖼️ Photo / Video</span>
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                    {mediaItems.length > 0 ? `${mediaItems.length} selected ✓` : 'Photos or Video'}
                  </span>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    disabled={isUploading}
                    onChange={handleGalleryFileChange}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    if (!isPollEnabled) {
                      handleClearAllMedia();
                      setSelectedAttachment(null);
                      setBackgroundGradient(null);
                      setIsPollEnabled(true);
                      setActivePanel('poll');
                    } else {
                      setIsPollEnabled(false);
                      setPollQuestion('');
                      setPollOptions(['', '']);
                      if (activePanel === 'poll') setActivePanel('none');
                    }
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    <span className="w-9 h-9 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <BarChart2 className="w-5 h-5" />
                    </span>
                    <span>📊 Create Poll</span>
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                    {isPollEnabled ? 'Active ✓' : '2–4 options'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActivePanel((prev) => (prev === 'feeling' ? 'none' : 'feeling'))
                  }
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    <span className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <Smile className="w-5 h-5" />
                    </span>
                    <span>😊 Feeling / Activity</span>
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-zinc-500 truncate max-w-[140px]">
                    {feeling ? `${feeling.emoji} ${feeling.label}` : 'Select'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActivePanel((prev) => (prev === 'tag' ? 'none' : 'tag'))}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    <span className="w-9 h-9 rounded-xl bg-blue-500/12 text-[#1877F2] dark:text-blue-400 flex items-center justify-center shrink-0">
                      <UserPlus className="w-5 h-5" />
                    </span>
                    <span>👥 Tag Friends</span>
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-zinc-500">
                    {taggedFriends.length > 0 ? `${taggedFriends.length} tagged` : 'Followers'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActivePanel((prev) => (prev === 'location' ? 'none' : 'location'))
                  }
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-zinc-100">
                    <span className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </span>
                    <span>📍 Check-in / Location</span>
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-zinc-500 truncate max-w-[140px]">
                    {location.trim() || 'Search place'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
