import {
  CSSProperties,
  memo,
  MouseEvent as ReactMouseEvent,
  RefObject,
  TouchEvent as ReactTouchEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Film, Search, Smile, Sparkles, Sticker, X } from 'lucide-react';
import {
  DESI_STICKER_PACKS,
  EMOJI_3D_CATALOG,
  Emoji3DItem,
  EmojiCategory,
  Gif3DAnimation,
  GifCategory,
  ReactionGifItem,
  StickerCategory,
  StickerItem,
  TRENDING_GIFS,
  getNotoAnimatedEmojiUrl,
} from '../data/emojiAndGifCatalog';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, MediaAttachment } from '../types';

/**
 * Inserts text cleanly at the current cursor / selection range of an input or textarea,
 * then restores focus and places the caret immediately after the inserted text.
 */
export function insertTextAtCursor(
  el: HTMLInputElement | HTMLTextAreaElement | null | undefined,
  currentValue: string,
  textToInsert: string,
  onChange: (nextValue: string) => void
): void {
  if (!el) {
    onChange(`${currentValue}${textToInsert}`);
    return;
  }

  const start =
    typeof el.selectionStart === 'number' ? el.selectionStart : currentValue.length;
  const end =
    typeof el.selectionEnd === 'number' ? el.selectionEnd : currentValue.length;

  const nextValue =
    currentValue.slice(0, start) + textToInsert + currentValue.slice(end);
  onChange(nextValue);

  requestAnimationFrame(() => {
    try {
      el.focus();
      const nextPos = start + textToInsert.length;
      el.setSelectionRange(nextPos, nextPos);
    } catch {
      // Ignore selection range errors on non-text input types
    }
  });
}

function triggerSoftHapticTap(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(15);
    } catch {
      // Ignore vibration errors in restricted browsers
    }
  }
}

interface Emoji3DGraphicProps {
  emoji: string;
  codepoint?: string;
  label: string;
  sizeClass?: string;
}

export function Emoji3DGraphic({
  emoji,
  label,
  sizeClass = 'w-14 h-14',
}: Emoji3DGraphicProps) {
  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center justify-center leading-none select-none drop-shadow-[0_4px_6px_rgba(15,23,42,0.28)] ${sizeClass}`}
      style={{ fontSize: '2.35em' }}
    >
      {emoji}
    </span>
  );
}

const ANIMATION_CLASS_MAP: Record<Gif3DAnimation, string> = {
  bounce: 'anim-gif3d-bounce',
  laugh: 'anim-gif3d-laugh',
  pulse: 'anim-gif3d-pulse',
  dance: 'anim-gif3d-dance',
  mindblown: 'anim-gif3d-mindblown',
};

interface Animated3DGifCardProps {
  emoji: string;
  title: string;
  gradientClass: string;
  animation: Gif3DAnimation;
  particles?: [string, string, string];
  compact?: boolean;
}

const Animated3DGifCard = memo(function Animated3DGifCard({
  emoji,
  title,
  gradientClass,
  animation,
  particles = ['✨', '💫', '⭐'],
  compact = false,
}: Animated3DGifCardProps) {
  const animClass = ANIMATION_CLASS_MAP[animation] ?? 'anim-gif3d-bounce';

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${gradientClass} flex flex-col items-center justify-center overflow-hidden select-none ${
        compact ? 'p-2' : 'p-3'
      }`}
    >
      {/* Glossy 3D studio radial spotlight & SVG ring shimmer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full bg-white/25 blur-xl"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 120 80"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
        preserveAspectRatio="none"
      >
        <circle cx="22" cy="18" r="14" fill="white" fillOpacity="0.22" />
        <circle cx="98" cy="64" r="20" fill="white" fillOpacity="0.16" />
        <path
          d="M0,12 Q60,34 120,8 L120,0 L0,0 Z"
          fill="white"
          fillOpacity="0.32"
        />
      </svg>

      {/* Floating animated 3D reaction particles */}
      <span
        aria-hidden="true"
        className="anim-gif3d-particle pointer-events-none absolute top-2 left-2.5 text-xs drop-shadow"
      >
        {particles[0]}
      </span>
      <span
        aria-hidden="true"
        className="anim-gif3d-particle pointer-events-none absolute bottom-6 right-2.5 text-xs drop-shadow"
        style={{ animationDelay: '0.45s' }}
      >
        {particles[1]}
      </span>
      <span
        aria-hidden="true"
        className="anim-gif3d-particle pointer-events-none absolute top-6 right-3 text-[11px] drop-shadow"
        style={{ animationDelay: '0.85s' }}
      >
        {particles[2]}
      </span>

      {/* Animated 3D Hero Emoji */}
      <div
        className={`relative z-10 flex items-center justify-center ${animClass} ${
          compact ? 'text-[34px]' : 'text-[44px]'
        } leading-none drop-shadow-[0_6px_10px_rgba(15,23,42,0.36)]`}
      >
        <span role="img" aria-label={title}>
          {emoji}
        </span>
      </div>

      {/* Crisp Title Pill */}
      <p
        className={`relative z-10 mt-1.5 px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-[2px] font-extrabold text-white text-center leading-tight line-clamp-1 max-w-full shadow-sm ${
          compact ? 'text-[10px]' : 'text-[11px]'
        }`}
      >
        {title}
      </p>

      {/* 3D GIF Badge */}
      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/50 backdrop-blur-sm border border-white/20 text-white text-[8px] font-extrabold tracking-wider uppercase">
        3D GIF
      </span>
    </div>
  );
});

interface DieCutStickerCardProps {
  emoji: string;
  caption: string;
  gradientClass: string;
  tiltClass?: string;
  compact?: boolean;
  inBubble?: boolean;
}

const DieCutStickerCard = memo(function DieCutStickerCard({
  emoji,
  caption,
  gradientClass,
  tiltClass = '',
  compact = false,
  inBubble = false,
}: DieCutStickerCardProps) {
  return (
    <div
      className={`sticker-die-cut relative bg-gradient-to-br ${gradientClass} rounded-2xl flex flex-col items-center justify-center overflow-hidden select-none ${tiltClass} ${
        inBubble
          ? compact
            ? 'w-28 h-28 p-2'
            : 'w-36 h-36 p-2.5'
          : 'w-full h-full p-2'
      }`}
    >
      {/* Glossy die-cut specular top highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-0.5 h-1/2 rounded-t-xl bg-gradient-to-b from-white/40 to-transparent"
      />

      <span
        role="img"
        aria-label={caption}
        className={`relative z-10 leading-none drop-shadow-[0_5px_8px_rgba(15,23,42,0.38)] ${
          inBubble
            ? compact
              ? 'text-[42px]'
              : 'text-[54px]'
            : compact
            ? 'text-[34px]'
            : 'text-[40px]'
        }`}
      >
        {emoji}
      </span>

      <span
        className={`relative z-10 mt-1.5 px-2 py-0.5 rounded-full bg-white text-slate-900 font-black tracking-tight text-center leading-tight shadow-md max-w-full truncate ${
          inBubble
            ? compact
              ? 'text-[10px]'
              : 'text-xs'
            : 'text-[10px]'
        }`}
      >
        {caption}
      </span>
    </div>
  );
});

interface MediaAttachmentPreviewProps {
  attachment: MediaAttachment;
  onRemove?: () => void;
  compact?: boolean;
}

export function MediaAttachmentPreview({
  attachment,
  onRemove,
  compact = false,
}: MediaAttachmentPreviewProps) {
  const { language, t } = useLanguage();

  const matchedSticker = useMemo(() => {
    if (attachment.type !== 'sticker') return undefined;
    if (attachment.stickerId) {
      const byId = DESI_STICKER_PACKS.find((s) => s.id === attachment.stickerId);
      if (byId) return byId;
    }
    return DESI_STICKER_PACKS.find(
      (s) =>
        s.emoji === attachment.emoji &&
        (attachment.stickerCaption
          ? s.captionEn === attachment.stickerCaption ||
            s.captionHi === attachment.stickerCaption
          : true)
    );
  }, [attachment.emoji, attachment.stickerCaption, attachment.stickerId, attachment.type]);

  const matchedGif = useMemo(() => {
    if (attachment.type !== 'gif') return undefined;
    if (attachment.gifId) {
      const byId = TRENDING_GIFS.find((g) => g.id === attachment.gifId);
      if (byId) return byId;
    }
    return (
      TRENDING_GIFS.find(
        (g) =>
          g.codepoint === attachment.codepoint &&
          (attachment.category ? g.category === attachment.category : true)
      ) ?? TRENDING_GIFS.find((g) => g.codepoint === attachment.codepoint)
    );
  }, [attachment.category, attachment.codepoint, attachment.gifId, attachment.type]);

  if (attachment.type === 'sticker') {
    const caption =
      attachment.stickerCaption ||
      (matchedSticker
        ? language === 'hi'
          ? matchedSticker.captionHi
          : matchedSticker.captionEn
        : attachment.label || '3D Sticker');
    const gradientClass =
      attachment.stickerGradient || matchedSticker?.gradientClass;
    const tiltClass = matchedSticker?.tiltClass || '-rotate-1';

    if (gradientClass) {
      return (
        <div className="relative inline-flex items-center justify-center p-1">
          <DieCutStickerCard
            emoji={attachment.emoji || matchedSticker?.emoji || '🙏'}
            caption={caption}
            gradientClass={gradientClass}
            tiltClass={tiltClass}
            compact={compact}
            inBubble
          />
          {onRemove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              aria-label={t.emojiGifPicker.removeAttachment}
              className="absolute -top-1 -right-1 z-20 w-6 h-6 rounded-full bg-slate-900/85 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer shadow-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      );
    }

    // Standalone glossy 3D Emoji Sticker fallback
    return (
      <div className="relative inline-flex items-center justify-center p-1">
        <div
          className={`sticker-die-cut rounded-full bg-gradient-to-br from-amber-50 via-white to-sky-100 dark:from-[#23232A] dark:via-[#1B1B1F] dark:to-[#111113] flex items-center justify-center ${
            compact ? 'w-20 h-20' : 'w-24 h-24'
          }`}
        >
          <span
            role="img"
            aria-label={caption}
            className={`${
              compact ? 'text-4xl' : 'text-5xl'
            } leading-none drop-shadow-[0_5px_8px_rgba(15,23,42,0.28)]`}
          >
            {attachment.emoji || '✨'}
          </span>
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            aria-label={t.emojiGifPicker.removeAttachment}
            className="absolute -top-1 -right-1 z-20 w-6 h-6 rounded-full bg-slate-900/85 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer shadow-md"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }

  const gradientClass =
    matchedGif?.gradientClass ?? 'from-[#1877F2] via-indigo-600 to-purple-600';
  const title =
    attachment.label ||
    (matchedGif
      ? language === 'hi'
        ? matchedGif.titleHi
        : matchedGif.titleEn
      : '3D GIF');
  const animation =
    (attachment.gifAnimation as Gif3DAnimation | undefined) ??
    matchedGif?.animation ??
    'bounce';
  const particles = matchedGif?.particles ?? ['✨', '💫', '⭐'];

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border border-white/25 shadow-lg ${
        compact ? 'w-40 h-28' : 'w-52 h-36'
      }`}
    >
      <Animated3DGifCard
        emoji={attachment.emoji || matchedGif?.emoji || '🎉'}
        title={title}
        gradientClass={gradientClass}
        animation={animation}
        particles={particles}
        compact={compact}
      />
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label={t.emojiGifPicker.removeAttachment}
          className="absolute top-1.5 left-1.5 z-20 w-6 h-6 rounded-full bg-black/65 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer shadow"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

interface EmojiGifPickerProps {
  onSelectEmoji: (emoji: string) => void;
  onSelectAttachment?: (attachment: MediaAttachment) => void;
  targetInputRef?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  placement?: 'top' | 'bottom';
  align?: 'left' | 'right';
  buttonClassName?: string;
  compactButton?: boolean;
  darkSurface?: boolean;
  usePortal?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onBeforeOpen?: () => void;
}

export function EmojiGifPicker({
  onSelectEmoji,
  onSelectAttachment,
  targetInputRef,
  placement = 'top',
  align = 'right',
  buttonClassName = '',
  compactButton = false,
  darkSurface = false,
  usePortal = false,
  isOpen: controlledOpen,
  onOpenChange,
  onBeforeOpen,
}: EmojiGifPickerProps) {
  const { language, t } = useLanguage();
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const [activeTab, setActiveTab] = useState<'emojis' | 'gifs' | 'stickers'>('emojis');
  const [emojiCategory, setEmojiCategory] = useState<EmojiCategory>('all');
  const [gifCategory, setGifCategory] = useState<GifCategory>('all');
  const [stickerCategory, setStickerCategory] = useState<StickerCategory>('all');
  const [emojiSearch, setEmojiSearch] = useState('');
  const [gifSearch, setGifSearch] = useState('');
  const [stickerSearch, setStickerSearch] = useState('');
  const [portalStyle, setPortalStyle] = useState<CSSProperties | null>(null);
  const [inlineShiftX, setInlineShiftX] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const setPickerOpen = (next: boolean) => {
    if (next) {
      onBeforeOpen?.();
    }
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  useLayoutEffect(() => {
    if (!isOpen || typeof window === 'undefined') {
      setPortalStyle(null);
      setInlineShiftX(0);
      return;
    }

    const updatePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const edgePad = 12;

      if (usePortal) {
        const anchor = wrapperRef.current;
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        const isMobile = vw < 640;
        const drawerW = isMobile
          ? Math.max(240, vw - edgePad * 2)
          : Math.min(376, vw - edgePad * 2);

        let left = isMobile
          ? edgePad
          : align === 'left'
          ? rect.left
          : rect.right - drawerW;
        left = Math.max(edgePad, Math.min(vw - drawerW - edgePad, left));

        if (placement === 'top') {
          const bottom = Math.max(12, vh - rect.top + 10);
          const maxAvail = Math.max(180, vh - bottom - 12);
          const targetHeight = Math.min(Math.round(vh * 0.41), maxAvail);
          setPortalStyle({
            position: 'fixed',
            left: `${Math.round(left)}px`,
            bottom: `${Math.round(bottom)}px`,
            width: `${Math.round(drawerW)}px`,
            maxWidth: `calc(100vw - ${edgePad * 2}px)`,
            height: `${targetHeight}px`,
            maxHeight: `${Math.min(Math.round(vh * 0.42), maxAvail)}px`,
            zIndex: 45,
          });
        } else {
          const targetHeight = Math.min(Math.round(vh * 0.41), Math.max(180, vh - 24));
          const top = Math.max(12, Math.min(vh - targetHeight - 12, rect.bottom + 8));
          const maxAvail = Math.max(180, vh - top - 12);
          setPortalStyle({
            position: 'fixed',
            left: `${Math.round(left)}px`,
            top: `${Math.round(top)}px`,
            width: `${Math.round(drawerW)}px`,
            maxWidth: `calc(100vw - ${edgePad * 2}px)`,
            height: `${Math.min(targetHeight, maxAvail)}px`,
            maxHeight: `${Math.min(Math.round(vh * 0.42), maxAvail)}px`,
            zIndex: 10050,
          });
        }
        return;
      }

      const popover = popoverRef.current;
      if (!popover) return;
      const popRect = popover.getBoundingClientRect();
      let delta = 0;
      if (popRect.left < edgePad) {
        delta = edgePad - popRect.left;
      } else if (popRect.right > vw - edgePad) {
        delta = vw - edgePad - popRect.right;
      }
      if (Math.abs(delta) > 0.5) {
        setInlineShiftX((prev) => Math.round(prev + delta));
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, usePortal, placement, align]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPickerOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => {
      window.removeEventListener('keydown', handleEsc, true);
    };
  }, [isOpen]);

  const filteredEmojis = useMemo(() => {
    const q = emojiSearch.trim().toLowerCase();
    return EMOJI_3D_CATALOG.filter((item) => {
      if (emojiCategory !== 'all' && item.category !== emojiCategory) return false;
      if (!q) return true;
      return (
        item.emoji.includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        item.labelHi.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.includes(q))
      );
    });
  }, [emojiCategory, emojiSearch]);

  const filteredGifs = useMemo(() => {
    const q = gifSearch.trim().toLowerCase();
    return TRENDING_GIFS.filter((gif) => {
      if (gifCategory !== 'all' && gif.category !== gifCategory) return false;
      if (!q) return true;
      return (
        gif.emoji.includes(q) ||
        gif.titleEn.toLowerCase().includes(q) ||
        gif.titleHi.toLowerCase().includes(q) ||
        gif.category.toLowerCase().includes(q) ||
        gif.tags.some((tag) => tag.includes(q))
      );
    });
  }, [gifCategory, gifSearch]);

  const filteredStickers = useMemo(() => {
    const q = stickerSearch.trim().toLowerCase();
    return DESI_STICKER_PACKS.filter((stk) => {
      if (stickerCategory !== 'all' && stk.category !== stickerCategory) return false;
      if (!q) return true;
      return (
        stk.emoji.includes(q) ||
        stk.captionEn.toLowerCase().includes(q) ||
        stk.captionHi.toLowerCase().includes(q) ||
        stk.category.toLowerCase().includes(q) ||
        stk.tags.some((tag) => tag.includes(q))
      );
    });
  }, [stickerCategory, stickerSearch]);

  const emojiCategoryTabs: { id: EmojiCategory; label: string }[] = [
    { id: 'all', label: t.emojiGifPicker.emojiCategories.all },
    { id: 'smileys_love', label: t.emojiGifPicker.emojiCategories.smileys_love },
    { id: 'reactions_hands', label: t.emojiGifPicker.emojiCategories.reactions_hands },
    { id: 'desi_festival', label: t.emojiGifPicker.emojiCategories.desi_festival },
    { id: 'animals_nature', label: t.emojiGifPicker.emojiCategories.animals_nature },
    { id: 'food_party', label: t.emojiGifPicker.emojiCategories.food_party },
  ];

  const gifCategoryTabs: { id: GifCategory; label: string }[] = [
    { id: 'all', label: t.emojiGifPicker.gifCategories.all },
    { id: 'funny', label: t.emojiGifPicker.gifCategories.funny },
    { id: 'love', label: t.emojiGifPicker.gifCategories.love },
    { id: 'desi', label: t.emojiGifPicker.gifCategories.desi },
    { id: 'hype', label: t.emojiGifPicker.gifCategories.hype },
    { id: 'moods', label: t.emojiGifPicker.gifCategories.moods },
  ];

  const stickerCategoryTabs: { id: StickerCategory; label: string }[] = [
    { id: 'all', label: t.emojiGifPicker.stickerCategories.all },
    { id: 'desi', label: t.emojiGifPicker.stickerCategories.desi },
    { id: 'greetings', label: t.emojiGifPicker.stickerCategories.greetings },
    { id: 'emotions', label: t.emojiGifPicker.stickerCategories.emotions },
    { id: 'celebration', label: t.emojiGifPicker.stickerCategories.celebration },
  ];

  const focusTargetInput = () => {
    if (!targetInputRef) return;
    requestAnimationFrame(() => {
      targetInputRef.current?.focus();
    });
  };

  const handleEmojiTap = (e: ReactMouseEvent<HTMLButtonElement>, item: Emoji3DItem) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectEmoji(item.emoji);
    setPickerOpen(false);
    focusTargetInput();
  };

  const handleGifTap = (e: ReactMouseEvent<HTMLButtonElement>, gif: ReactionGifItem) => {
    e.preventDefault();
    e.stopPropagation();
    triggerSoftHapticTap();
    const title = language === 'hi' ? gif.titleHi : gif.titleEn;
    if (onSelectAttachment) {
      onSelectAttachment({
        type: 'gif',
        gifId: gif.id,
        gifAnimation: gif.animation,
        emoji: gif.emoji,
        codepoint: gif.codepoint,
        url: getNotoAnimatedEmojiUrl(gif.codepoint, 'gif'),
        label: title,
        category: gif.category,
      });
    } else {
      onSelectEmoji(`${gif.emoji} ${title}`);
    }
    setPickerOpen(false);
    focusTargetInput();
  };

  const handleStickerTap = (
    e: ReactMouseEvent<HTMLButtonElement>,
    stk: StickerItem
  ) => {
    e.preventDefault();
    e.stopPropagation();
    triggerSoftHapticTap();
    const caption = language === 'hi' ? stk.captionHi : stk.captionEn;
    if (onSelectAttachment) {
      onSelectAttachment({
        type: 'sticker',
        stickerId: stk.id,
        stickerCaption: caption,
        stickerGradient: stk.gradientClass,
        emoji: stk.emoji,
        codepoint: stk.codepoint,
        url: getNotoAnimatedEmojiUrl(stk.codepoint, 'webp'),
        label: caption,
        category: stk.category,
      });
    } else {
      onSelectEmoji(caption.includes(stk.emoji) ? caption : `${stk.emoji} ${caption}`);
    }
    setPickerOpen(false);
    focusTargetInput();
  };

  const keepInputFocus = (e: ReactMouseEvent<HTMLButtonElement>) => {
    // Prevent blurring the active text input on tap/click so selection range & keyboard stay intact
    e.preventDefault();
    e.stopPropagation();
  };

  const stopTouchBubble = (e: ReactTouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
  };

  const positionClass =
    placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2';
  const alignClass = align === 'left' ? 'left-0' : 'right-0';

  const getTabClass = (tab: 'emojis' | 'gifs' | 'stickers') =>
    `min-w-0 min-h-[28px] px-1.5 sm:px-2 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap overflow-hidden ${
      activeTab === tab
        ? 'btn-royal-glow'
        : 'border border-transparent text-slate-600 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <div
      ref={wrapperRef}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={stopTouchBubble}
      className={`relative shrink-0 ${!usePortal && isOpen ? 'z-50' : ''}`}
    >
      <button
        type="button"
        onMouseDown={keepInputFocus}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setPickerOpen(!isOpen);
        }}
        aria-label={t.emojiGifPicker.triggerAria}
        aria-expanded={isOpen}
        title={t.emojiGifPicker.studioTitle}
        className={
          buttonClassName ||
          `min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
            darkSurface
              ? isOpen
                ? 'btn-royal-glow'
                : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
              : isOpen
              ? 'bg-[#1877F2]/15 text-[#1877F2] dark:bg-[#1877F2]/25 dark:text-[#60A5FA]'
              : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB]'
          }`
        }
      >
        <Smile className="w-4 h-4 shrink-0 text-[#FF9933]" />
        {!compactButton && (
          <span className="text-[11px] font-extrabold tracking-tight">3D</span>
        )}
      </button>

      {isOpen && (() => {
        const dialogNode = (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={t.emojiGifPicker.studioTitle}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={stopTouchBubble}
          style={
            usePortal
              ? portalStyle ?? undefined
              : inlineShiftX !== 0
              ? { transform: `translateX(${inlineShiftX}px)` }
              : undefined
          }
          className={`${
            usePortal
              ? 'fixed z-40 flex flex-col h-[41vh] max-h-[42vh] w-full max-w-[calc(100vw-24px)] box-border bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border border-slate-200 dark:border-[#242429] rounded-2xl shadow-2xl overflow-hidden overflow-x-hidden'
              : `absolute ${positionClass} ${alignClass} z-[80] flex flex-col h-[41vh] max-h-[42vh] w-[min(352px,calc(100vw-24px))] sm:w-[376px] max-w-[calc(100vw-24px)] box-border bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border border-slate-200 dark:border-[#242429] rounded-2xl shadow-2xl overflow-hidden overflow-x-hidden`
          }`}
        >
          {/* Compact Single-Row Top Tabs: 3D Emojis | 3D GIFs | Stickers */}
          <div className="px-2 py-1.5 border-b border-slate-100 dark:border-[#242429] bg-slate-50/90 dark:bg-[#09090B] w-full box-border shrink-0">
            <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-200/80 dark:bg-[#1B1B1F] rounded-xl w-full min-w-0 box-border">
              <button
                type="button"
                onMouseDown={keepInputFocus}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab('emojis');
                }}
                className={getTabClass('emojis')}
              >
                <Sparkles
                  className={`w-3 h-3 shrink-0 ${
                    activeTab === 'emojis' ? 'text-white' : 'text-[#FF9933]'
                  }`}
                />
                <span className="truncate">{t.emojiGifPicker.emojisTab}</span>
              </button>
              <button
                type="button"
                onMouseDown={keepInputFocus}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab('gifs');
                }}
                className={getTabClass('gifs')}
              >
                <Film
                  className={`w-3 h-3 shrink-0 ${
                    activeTab === 'gifs' ? 'text-white' : 'text-[#1877F2]'
                  }`}
                />
                <span className="truncate">{t.emojiGifPicker.gifsTab}</span>
              </button>
              <button
                type="button"
                onMouseDown={keepInputFocus}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab('stickers');
                }}
                className={getTabClass('stickers')}
              >
                <Sticker
                  className={`w-3 h-3 shrink-0 ${
                    activeTab === 'stickers' ? 'text-white' : 'text-emerald-500'
                  }`}
                />
                <span className="truncate">{t.emojiGifPicker.stickersTab}</span>
              </button>
            </div>
          </div>

          {activeTab === 'emojis' ? (
            <div className="flex-1 min-h-0 flex flex-col px-2.5 pt-1.5 pb-1.5 gap-1.5 w-full min-w-0 box-border">
              {/* Slim Search */}
              <div className="relative w-full min-w-0 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={emojiSearch}
                  onChange={(e) => setEmojiSearch(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={t.emojiGifPicker.searchEmojisPlaceholder}
                  className="w-full min-w-0 box-border h-[30px] pl-7 pr-2.5 py-0.5 bg-slate-100 dark:bg-[#1B1B1F] border border-transparent dark:border-[#2A2A30] rounded-lg text-xs text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] focus:outline-none"
                />
              </div>

              {/* Slim Category Pills */}
              <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0 w-full max-w-full">
                {emojiCategoryTabs.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseDown={keepInputFocus}
                    onClick={(e) => {
                      e.stopPropagation();
                      setEmojiCategory(cat.id);
                    }}
                    className={`h-[24px] px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      emojiCategory === cat.id
                        ? 'btn-royal-glow'
                        : 'border border-transparent bg-slate-100 dark:bg-[#1B1B1F] text-slate-600 dark:text-[#B0B3B8]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Frameless 7-Column 3D Emoji Grid */}
              {filteredEmojis.length === 0 ? (
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <p className="text-center text-xs text-slate-500 dark:text-[#B0B3B8]">
                    {t.emojiGifPicker.noEmojisFound}
                  </p>
                </div>
              ) : (
                <div
                  className="grid grid-cols-7 gap-2 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain py-1 px-0.5 w-full min-w-0 content-start"
                  style={{ willChange: 'transform', WebkitOverflowScrolling: 'touch' }}
                >
                  {filteredEmojis.map((item) => {
                    const label = language === 'hi' ? item.labelHi : item.labelEn;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseDown={keepInputFocus}
                        onClick={(e) => handleEmojiTap(e, item)}
                        title={label}
                        aria-label={label}
                        className="w-full min-w-0 h-10 rounded-xl bg-transparent hover:bg-slate-100/90 dark:hover:bg-white/10 active:scale-90 transition-transform flex items-center justify-center cursor-pointer select-none"
                      >
                        <span
                          role="img"
                          aria-hidden="true"
                          className="text-[25px] leading-none select-none drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)]"
                        >
                          {item.emoji}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : activeTab === 'gifs' ? (
            <div className="flex-1 min-h-0 flex flex-col px-2.5 pt-1.5 pb-1.5 gap-1.5 w-full min-w-0 box-border">
              {/* Slim Search 3D GIFs */}
              <div className="relative w-full min-w-0 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={gifSearch}
                  onChange={(e) => setGifSearch(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={t.emojiGifPicker.searchGifsPlaceholder}
                  className="w-full min-w-0 box-border h-[30px] pl-7 pr-2.5 py-0.5 bg-slate-100 dark:bg-[#1B1B1F] border border-transparent dark:border-[#2A2A30] rounded-lg text-xs text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] focus:outline-none"
                />
              </div>

              {/* Slim 3D GIF Category Pills */}
              <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0 w-full max-w-full">
                {gifCategoryTabs.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseDown={keepInputFocus}
                    onClick={(e) => {
                      e.stopPropagation();
                      setGifCategory(cat.id);
                    }}
                    className={`h-[24px] px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      gifCategory === cat.id
                        ? 'btn-royal-glow'
                        : 'border border-transparent bg-slate-100 dark:bg-[#1B1B1F] text-slate-600 dark:text-[#B0B3B8]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Animated 3D GIF Reaction Cards */}
              {filteredGifs.length === 0 ? (
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <p className="text-center text-xs text-slate-500 dark:text-[#B0B3B8]">
                    {t.emojiGifPicker.noGifsFound}
                  </p>
                </div>
              ) : (
                <div
                  className="grid grid-cols-2 gap-2 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain py-0.5 w-full min-w-0 content-start"
                  style={{ willChange: 'transform', WebkitOverflowScrolling: 'touch' }}
                >
                  {filteredGifs.map((gif) => {
                    const title = language === 'hi' ? gif.titleHi : gif.titleEn;
                    return (
                      <button
                        key={gif.id}
                        type="button"
                        data-skip-press-vibrate="true"
                        onMouseDown={keepInputFocus}
                        onClick={(e) => handleGifTap(e, gif)}
                        aria-label={title}
                        className="w-full min-w-0 h-20 sm:h-24 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-[#242429] hover:scale-[1.02] active:scale-[0.97] transition-transform cursor-pointer text-left shadow-sm"
                      >
                        <Animated3DGifCard
                          emoji={gif.emoji}
                          title={title}
                          gradientClass={gif.gradientClass}
                          animation={gif.animation}
                          particles={gif.particles}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col px-2.5 pt-1.5 pb-1.5 gap-1.5 w-full min-w-0 box-border">
              {/* Slim Search Stickers */}
              <div className="relative w-full min-w-0 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={stickerSearch}
                  onChange={(e) => setStickerSearch(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={t.emojiGifPicker.searchStickersPlaceholder}
                  className="w-full min-w-0 box-border h-[30px] pl-7 pr-2.5 py-0.5 bg-slate-100 dark:bg-[#1B1B1F] border border-transparent dark:border-[#2A2A30] rounded-lg text-xs text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:bg-white dark:focus:bg-[#1B1B1F] focus:border-[#1877F2] focus:outline-none"
                />
              </div>

              {/* Slim Sticker Category Pills */}
              <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden shrink-0 w-full max-w-full">
                {stickerCategoryTabs.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onMouseDown={keepInputFocus}
                    onClick={(e) => {
                      e.stopPropagation();
                      setStickerCategory(cat.id);
                    }}
                    className={`h-[24px] px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      stickerCategory === cat.id
                        ? 'btn-royal-glow'
                        : 'border border-transparent bg-slate-100 dark:bg-[#1B1B1F] text-slate-600 dark:text-[#B0B3B8]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Die-Cut Desi & Trending Stickers */}
              {filteredStickers.length === 0 ? (
                <div className="flex-1 min-h-0 flex items-center justify-center">
                  <p className="text-center text-xs text-slate-500 dark:text-[#B0B3B8]">
                    {t.emojiGifPicker.noStickersFound}
                  </p>
                </div>
              ) : (
                <div
                  className="grid grid-cols-3 gap-2 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain py-0.5 px-0.5 w-full min-w-0 content-start"
                  style={{ willChange: 'transform', WebkitOverflowScrolling: 'touch' }}
                >
                  {filteredStickers.map((stk) => {
                    const caption = language === 'hi' ? stk.captionHi : stk.captionEn;
                    return (
                      <button
                        key={stk.id}
                        type="button"
                        data-skip-press-vibrate="true"
                        onMouseDown={keepInputFocus}
                        onClick={(e) => handleStickerTap(e, stk)}
                        aria-label={caption}
                        className="w-full min-w-0 h-20 sm:h-24 rounded-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer flex items-center justify-center"
                      >
                        <DieCutStickerCard
                          emoji={stk.emoji}
                          caption={caption}
                          gradientClass={stk.gradientClass}
                          tiltClass={stk.tiltClass}
                          compact
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        );

        const backdropNode = (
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
              setPickerOpen(false);
            }}
            style={
              usePortal
                ? { zIndex: placement === 'top' ? 44 : 10049 }
                : undefined
            }
            className={usePortal ? 'fixed inset-0 bg-transparent' : 'fixed inset-0 z-40 bg-transparent'}
          />
        );

        const content = (
          <>
            {backdropNode}
            {dialogNode}
          </>
        );

        return usePortal && typeof document !== 'undefined'
          ? createPortal(content, document.body)
          : content;
      })()}
    </div>
  );
}
