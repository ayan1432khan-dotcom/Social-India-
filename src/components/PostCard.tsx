import { FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BadgeCheck,
  BarChart2,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Heart,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  MoreVertical,
  Pencil,
  Pin,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { buildSampleReactionUsers, REACTION_OPTIONS } from '../data/initialData';
import { useShareSheet } from '../context/ShareContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AppLanguage,
  CommentItem,
  Friend,
  FriendRequestItem,
  MediaAttachment,
  Post,
  ReactionType,
} from '../types';
import { getFriendshipStateForUser } from '../utils/friendships';
import { formatExactDateTitle, formatPostTimestamp } from '../utils/timeFormat';
import { EmojiGifPicker, MediaAttachmentPreview, insertTextAtCursor } from './EmojiGifPicker';
import { FeedVideoPlayer } from './FeedVideoPlayer';
import { FlatList } from './FlatList';
import { FollowGlassButton } from './FollowGlassButton';
import { ResilientImage } from './ResilientImage';
import { buildPostSharePayload } from './ShareBottomSheet';
import { UserAvatar } from './UserAvatar';

interface PostCardProps {
  post: Post;
  currentUserName: string;
  currentUserId?: string;
  currentUserAvatarUrl?: string | null;
  isAdmin?: boolean;
  forceReadOnlyOwner?: boolean;
  friends?: Friend[];
  friendRequests?: FriendRequestItem[];
  onReactPost: (postId: number, reaction: ReactionType) => void;
  onDoubleTapLike?: (postId: number) => void;
  onAddComment: (postId: number, commentText: string, attachment?: MediaAttachment) => void;
  onToggleSave?: (postId: number) => void;
  onTogglePin?: (postId: number) => void;
  onEditPost?: (postId: number, newText: string) => void;
  onDeletePost?: (postId: number) => void;
  onOpenUserProfile?: (userName: string) => void;
  onToggleFriendByName?: (userName: string, city?: string) => void;
  onVotePoll?: (postId: number, optionId: string) => void;
  onSelectLocation?: (location: string) => void;
}

const COMMENTS_PAGE_SIZE = 10;

interface CommentRowProps {
  comment: CommentItem;
  currentUserName: string;
  currentUserAvatarUrl?: string | null;
  language: AppLanguage;
  nowMs: number;
  viewProfileAria: string;
  onSelectAuthor: (authorName: string) => void;
}

const CommentRow = memo(function CommentRow({
  comment,
  currentUserName,
  currentUserAvatarUrl,
  language,
  nowMs,
  viewProfileAria,
  onSelectAuthor,
}: CommentRowProps) {
  return (
    <div className="flex items-start gap-2.5 bg-slate-50 dark:bg-[#1B1B1F] rounded-2xl px-3.5 py-2.5">
      <button
        type="button"
        onClick={() => onSelectAuthor(comment.author)}
        aria-label={viewProfileAria}
        className="rounded-full shrink-0 mt-0.5 cursor-pointer hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
      >
        <UserAvatar
          name={comment.author}
          avatarUrl={comment.author === currentUserName ? currentUserAvatarUrl : null}
          sizeClass="w-8 h-8"
          textClass="text-xs"
        />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-xs flex-wrap tabular-nums">
          <button
            type="button"
            onClick={() => onSelectAuthor(comment.author)}
            className="font-semibold text-slate-900 dark:text-[#E4E6EB] hover:underline cursor-pointer text-left"
          >
            {comment.author}
          </button>
          <span aria-hidden="true" className="text-slate-400 dark:text-[#B0B3B8]">
            ·
          </span>
          <time
            dateTime={comment.createdAt}
            className="text-slate-500 dark:text-[#B0B3B8]"
          >
            {formatPostTimestamp(comment.createdAt, comment.time, language, nowMs)}
          </time>
        </div>
        {comment.text && (
          <p className="mt-0.5 text-sm text-slate-700 dark:text-[#E4E6EB] break-words">
            {comment.text}
          </p>
        )}
        {comment.attachment && (
          <div className="mt-1.5">
            <MediaAttachmentPreview attachment={comment.attachment} compact />
          </div>
        )}
      </div>
    </div>
  );
});

function PostCardImpl({
  post,
  currentUserName,
  currentUserId,
  currentUserAvatarUrl,
  isAdmin = false,
  forceReadOnlyOwner = false,
  friends,
  friendRequests,
  onReactPost,
  onDoubleTapLike,
  onAddComment,
  onToggleSave,
  onTogglePin,
  onEditPost,
  onDeletePost,
  onOpenUserProfile,
  onToggleFriendByName,
  onVotePoll,
  onSelectLocation,
}: PostCardProps) {
  const { language, t } = useLanguage();
  const shareSheet = useShareSheet();
  const [isCommentsDrawerOpen, setIsCommentsDrawerOpen] = useState(false);
  const [visibleCommentsCount, setVisibleCommentsCount] = useState(COMMENTS_PAGE_SIZE);
  const [isReactionsModalOpen, setIsReactionsModalOpen] = useState(false);
  const [reactionModalFilter, setReactionModalFilter] = useState<'all' | ReactionType>('all');
  const [localAddedFriends, setLocalAddedFriends] = useState<Record<string, boolean>>({});
  const [showReactions, setShowReactions] = useState(false);
  const [hoveredReaction, setHoveredReaction] = useState<ReactionType | null>(null);
  const [showMenuSheet, setShowMenuSheet] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(post.text);
  const [commentInput, setCommentInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isMediaExpanded, setIsMediaExpanded] = useState(false);
  const [isTextExpanded, setIsTextExpanded] = useState(false);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const editInputRef = useRef<HTMLTextAreaElement | null>(null);
  const mediaContainerRef = useRef<HTMLDivElement | null>(null);
  const photoTapTimerRef = useRef<number | null>(null);
  const lastPhotoTapAtRef = useRef<number>(0);

  const likeContainerRef = useRef<HTMLDivElement | null>(null);
  const reactionBarRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const clickSuppressTimerRef = useRef<number | null>(null);
  const touchActiveResetTimerRef = useRef<number | null>(null);
  const touchActiveRef = useRef(false);
  const longPressTriggeredRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const hoveredReactionRef = useRef<ReactionType | null>(null);
  const lastTraySelectAtRef = useRef<number>(0);

  const isOwnPost = Boolean(
    !forceReadOnlyOwner &&
      (post.authorId && currentUserId
        ? post.authorId === currentUserId
        : post.author === currentUserName)
  );
  const canDelete = isOwnPost;
  const authorAvatar = isOwnPost ? currentUserAvatarUrl : null;
  void isAdmin;

  useEffect(() => {
    hoveredReactionRef.current = hoveredReaction;
  }, [hoveredReaction]);

  useEffect(() => {
    if (!isEditing) {
      setEditDraft(post.text);
      return;
    }
    const timer = window.setTimeout(() => {
      const el = editInputRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [isEditing, post.text]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => {
      window.clearInterval(interval);
      if (photoTapTimerRef.current !== null) {
        window.clearTimeout(photoTapTimerRef.current);
      }
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
      if (hoverOpenTimerRef.current !== null) {
        window.clearTimeout(hoverOpenTimerRef.current);
      }
      if (hoverCloseTimerRef.current !== null) {
        window.clearTimeout(hoverCloseTimerRef.current);
      }
      if (clickSuppressTimerRef.current !== null) {
        window.clearTimeout(clickSuppressTimerRef.current);
      }
      if (touchActiveResetTimerRef.current !== null) {
        window.clearTimeout(touchActiveResetTimerRef.current);
      }
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.reactionPickerActive;
      }
    };
  }, []);

  useEffect(() => {
    if (heartBurstKey === 0) return;
    const timer = window.setTimeout(() => setHeartBurstKey(0), 800);
    return () => window.clearTimeout(timer);
  }, [heartBurstKey]);

  const triggerDoubleTapLike = () => {
    setHeartBurstKey((prev) => prev + 1);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
    if (onDoubleTapLike) {
      onDoubleTapLike(post.id);
    } else if (!post.liked && !post.userReaction) {
      onReactPost(post.id, 'love');
    }
  };

  const handleToggleMediaExpand = useCallback(() => {
    setIsMediaExpanded((prev) => !prev);
  }, []);

  useEffect(() => {
    setIsMediaExpanded(false);
  }, [post.id]);

  useEffect(() => {
    if (!isMediaExpanded) return;
    const el = mediaContainerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let observer: IntersectionObserver | null = null;
    const armTimer = window.setTimeout(() => {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (!entry.isIntersecting || entry.intersectionRatio < 0.15) {
            setIsMediaExpanded(false);
          }
        },
        { threshold: [0, 0.15] }
      );
      observer.observe(el);
    }, 320);

    return () => {
      window.clearTimeout(armTimer);
      observer?.disconnect();
    };
  }, [isMediaExpanded]);

  const handlePhotoTap = () => {
    const now = Date.now();
    if (now - lastPhotoTapAtRef.current < 275) {
      lastPhotoTapAtRef.current = 0;
      if (photoTapTimerRef.current !== null) {
        window.clearTimeout(photoTapTimerRef.current);
        photoTapTimerRef.current = null;
      }
      triggerDoubleTapLike();
      return;
    }
    lastPhotoTapAtRef.current = now;
    if (photoTapTimerRef.current !== null) {
      window.clearTimeout(photoTapTimerRef.current);
    }
    photoTapTimerRef.current = window.setTimeout(() => {
      photoTapTimerRef.current = null;
      setIsMediaExpanded((prev) => !prev);
    }, 240);
  };

  useEffect(() => {
    if (!showReactions) {
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.reactionPickerActive;
      }
      return;
    }

    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reactionPickerActive = 'true';
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowReactions(false);
        setHoveredReaction(null);
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => {
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.reactionPickerActive;
      }
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showReactions]);

  useEffect(() => {
    if (!isCommentsDrawerOpen) return;
    setVisibleCommentsCount(COMMENTS_PAGE_SIZE);
  }, [isCommentsDrawerOpen, post.id]);

  useEffect(() => {
    if (!showMenuSheet && !isCommentsDrawerOpen && !isReactionsModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMenuSheet(false);
        setConfirmDelete(false);
        setIsCommentsDrawerOpen(false);
        setIsReactionsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showMenuSheet, isCommentsDrawerOpen, isReactionsModalOpen]);

  const paginatedComments = useMemo(
    () => post.comments.slice(0, visibleCommentsCount),
    [post.comments, visibleCommentsCount]
  );

  const hasMoreComments = visibleCommentsCount < post.comments.length;

  const handleLoadMoreComments = useCallback(() => {
    setVisibleCommentsCount((prev) =>
      prev >= post.comments.length ? prev : Math.min(post.comments.length, prev + COMMENTS_PAGE_SIZE)
    );
  }, [post.comments.length]);

  const handleSelectCommentAuthor = useCallback(
    (authorName: string) => {
      setIsCommentsDrawerOpen(false);
      onOpenUserProfile?.(authorName);
    },
    [onOpenUserProfile]
  );

  const commentKeyExtractor = useCallback((item: CommentItem) => item.id, []);

  const renderCommentItem = useCallback(
    ({ item }: { item: CommentItem }) => (
      <CommentRow
        comment={item}
        currentUserName={currentUserName}
        currentUserAvatarUrl={currentUserAvatarUrl}
        language={language}
        nowMs={nowMs}
        viewProfileAria={t.userProfile.viewProfileAria(item.author)}
        onSelectAuthor={handleSelectCommentAuthor}
      />
    ),
    [
      currentUserName,
      currentUserAvatarUrl,
      language,
      nowMs,
      t.userProfile,
      handleSelectCommentAuthor,
    ]
  );

  const activeReactionMeta = post.userReaction
    ? REACTION_OPTIONS.find((r) => r.type === post.userReaction)
    : null;

  const topReactionEmojis = REACTION_OPTIONS.filter(
    (opt) => (post.reactions?.[opt.type] ?? 0) > 0
  )
    .sort((a, b) => (post.reactions?.[b.type] ?? 0) - (post.reactions?.[a.type] ?? 0))
    .slice(0, 3)
    .map((opt) => opt.emoji);

  const getReactionButtonStyle = (type?: ReactionType | null) => {
    if (!type) {
      return 'text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] hover:text-slate-900 dark:hover:text-[#E4E6EB]';
    }
    switch (type) {
      case 'love':
        return 'text-[#E41E3F] dark:text-[#FF4D6D] bg-[#E41E3F]/10 dark:bg-[#FF4D6D]/15';
      case 'angry':
      case 'fire':
        return 'text-[#EA580C] dark:text-[#FB923C] bg-orange-500/10 dark:bg-orange-500/15';
      case 'care':
      case 'haha':
      case 'wow':
      case 'sad':
      case 'clap':
        return 'text-amber-600 dark:text-amber-400 bg-amber-500/10 dark:bg-amber-500/15';
      case 'namaste':
        return 'text-[#D97706] dark:text-[#FBBF24] bg-amber-500/10 dark:bg-amber-500/15';
      case 'like':
      default:
        return 'text-[#1877F2] dark:text-[#60A5FA] bg-[#1877F2]/10 dark:bg-[#1877F2]/15';
    }
  };

  const selectReactionFromTray = (reaction: ReactionType) => {
    const now = Date.now();
    if (now - lastTraySelectAtRef.current < 220) return;
    lastTraySelectAtRef.current = now;
    if (post.userReaction !== reaction) {
      onReactPost(post.id, reaction);
    }
    setHoveredReaction(null);
    setShowReactions(false);
  };

  const findReactionAtPoint = (clientX: number, clientY: number): ReactionType | null => {
    if (typeof document === 'undefined') return null;
    const hit = document.elementFromPoint(clientX, clientY);
    const btn = hit?.closest<HTMLElement>('[data-reaction-type]');
    if (!btn || !reactionBarRef.current?.contains(btn)) return null;
    return (btn.dataset.reactionType as ReactionType) ?? null;
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const openReactionsTrayWithHaptic = () => {
    longPressTriggeredRef.current = true;
    suppressNextClickRef.current = true;
    setShowReactions(true);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
  };

  const handleLikeTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    const touch = e.touches[0];
    if (!touch) return;

    touchActiveRef.current = true;
    if (touchActiveResetTimerRef.current !== null) {
      window.clearTimeout(touchActiveResetTimerRef.current);
      touchActiveResetTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (clickSuppressTimerRef.current !== null) {
      window.clearTimeout(clickSuppressTimerRef.current);
      clickSuppressTimerRef.current = null;
    }

    clearLongPressTimer();
    longPressTriggeredRef.current = false;
    suppressNextClickRef.current = false;
    pointerStartRef.current = { x: touch.clientX, y: touch.clientY };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      openReactionsTrayWithHaptic();
    }, 300);
  };

  const handleLikeTouchMove = (e: React.TouchEvent<HTMLButtonElement>) => {
    const touch = e.touches[0];
    if (!touch) return;

    if (!longPressTriggeredRef.current) {
      const start = pointerStartRef.current;
      if (start && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10) {
        clearLongPressTimer();
      }
      return;
    }

    if (e.cancelable) {
      e.preventDefault();
    }
    const found = findReactionAtPoint(touch.clientX, touch.clientY);
    setHoveredReaction(found);
  };

  const handleLikeTouchEnd = (e: React.TouchEvent<HTMLButtonElement>) => {
    clearLongPressTimer();
    pointerStartRef.current = null;

    touchActiveResetTimerRef.current = window.setTimeout(() => {
      touchActiveRef.current = false;
      touchActiveResetTimerRef.current = null;
    }, 450);

    if (longPressTriggeredRef.current) {
      if (e.cancelable) {
        e.preventDefault();
      }
      const touch = e.changedTouches[0];
      const chosen =
        (touch ? findReactionAtPoint(touch.clientX, touch.clientY) : null) ??
        hoveredReactionRef.current;
      longPressTriggeredRef.current = false;

      if (chosen) {
        selectReactionFromTray(chosen);
      } else {
        setHoveredReaction(null);
      }

      if (clickSuppressTimerRef.current !== null) {
        window.clearTimeout(clickSuppressTimerRef.current);
      }
      clickSuppressTimerRef.current = window.setTimeout(() => {
        suppressNextClickRef.current = false;
        clickSuppressTimerRef.current = null;
      }, 350);
    }
  };

  const handleLikeTouchCancel = () => {
    clearLongPressTimer();
    pointerStartRef.current = null;
    longPressTriggeredRef.current = false;
    setHoveredReaction(null);
    touchActiveResetTimerRef.current = window.setTimeout(() => {
      touchActiveRef.current = false;
      touchActiveResetTimerRef.current = null;
    }, 450);
  };

  const handleLikeMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (touchActiveRef.current || e.button !== 0) return;

    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }

    clearLongPressTimer();
    longPressTriggeredRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      openReactionsTrayWithHaptic();
    }, 300);

    const handleWindowMouseMove = (moveEvent: MouseEvent) => {
      if (!longPressTriggeredRef.current) {
        const start = pointerStartRef.current;
        if (
          start &&
          Math.hypot(moveEvent.clientX - start.x, moveEvent.clientY - start.y) > 10
        ) {
          clearLongPressTimer();
        }
        return;
      }
      const found = findReactionAtPoint(moveEvent.clientX, moveEvent.clientY);
      setHoveredReaction(found);
    };

    const cleanupMouseListeners = () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };

    const handleWindowMouseUp = (upEvent: MouseEvent) => {
      cleanupMouseListeners();
      clearLongPressTimer();
      pointerStartRef.current = null;

      if (longPressTriggeredRef.current) {
        const chosen =
          findReactionAtPoint(upEvent.clientX, upEvent.clientY) ??
          hoveredReactionRef.current;
        longPressTriggeredRef.current = false;

        if (chosen) {
          selectReactionFromTray(chosen);
        } else {
          setHoveredReaction(null);
        }

        if (clickSuppressTimerRef.current !== null) {
          window.clearTimeout(clickSuppressTimerRef.current);
        }
        clickSuppressTimerRef.current = window.setTimeout(() => {
          suppressNextClickRef.current = false;
          clickSuppressTimerRef.current = null;
        }, 160);
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
  };

  const handleLikeMouseEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || touchActiveRef.current) return;
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    if (showReactions) return;
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
    }
    hoverOpenTimerRef.current = window.setTimeout(() => {
      hoverOpenTimerRef.current = null;
      setShowReactions(true);
    }, 300);
  };

  const handleLikeMouseLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || touchActiveRef.current) return;
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
    }
    hoverCloseTimerRef.current = window.setTimeout(() => {
      hoverCloseTimerRef.current = null;
      setShowReactions(false);
      setHoveredReaction(null);
    }, 220);
  };

  const handleLikeButtonClick = () => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    setShowReactions(false);
    setHoveredReaction(null);
    onReactPost(post.id, post.userReaction ?? 'like');
  };

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentInput.trim();
    if (!trimmed) return;
    onAddComment(post.id, trimmed);
    setVisibleCommentsCount((prev) => Math.max(prev, post.comments.length + 1));
    setCommentInput('');
  };

  const handleCopyTextLink = async () => {
    const payload = buildPostSharePayload(
      post,
      t.shareSheet.videoFallbackCaption,
      t.shareSheet.postFallbackCaption
    );
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload.formattedText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleShare = () => {
    if (shareSheet) {
      shareSheet.openShareSheet(post);
      return;
    }
    void handleCopyTextLink();
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = editDraft.trim();
    const hasMedia = Boolean(post.image || post.attachment);
    if (!onEditPost || (!trimmed && !hasMedia)) {
      return;
    }
    onEditPost(post.id, trimmed);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(15);
      }
    } catch {
      // Ignore haptic vibration errors
    }
    setIsEditing(false);
  };

  const baseReactionUsers =
    post.reactionUsers && post.reactionUsers.length > 0
      ? post.reactionUsers
      : post.likes > 0
      ? buildSampleReactionUsers(post.id, post.author, post.reactions, post.likes)
      : [];

  const allReactors = [
    ...(post.userReaction
      ? [
          {
            id: 'self-reaction',
            name: currentUserName,
            city: '',
            verified: false,
            reaction: post.userReaction,
            isSelf: true,
          },
        ]
      : []),
    ...baseReactionUsers
      .filter((u) => u.name !== currentUserName)
      .map((u) => ({ ...u, isSelf: false })),
  ];

  const availableReactionTabs = REACTION_OPTIONS.map((opt) => {
    const countFromPost = post.reactions?.[opt.type] ?? 0;
    const countFromUsers = allReactors.filter((r) => r.reaction === opt.type).length;
    return {
      ...opt,
      count: Math.max(countFromPost, countFromUsers),
    };
  }).filter((item) => item.count > 0);

  const visibleReactors =
    reactionModalFilter === 'all'
      ? allReactors
      : allReactors.filter((r) => r.reaction === reactionModalFilter);

  const getUserFriendshipStatus = (name: string) => {
    const computed = getFriendshipStateForUser(
      currentUserName,
      name,
      friends,
      friendRequests
    );
    if (computed !== 'none') return computed;
    return localAddedFriends[name] ? 'friends' : 'none';
  };

  const isUserFriendAdded = (name: string) =>
    getUserFriendshipStatus(name) === 'friends';

  const handleToggleReactorFriend = (name: string, city?: string) => {
    if (onToggleFriendByName) {
      onToggleFriendByName(name, city);
      return;
    }
    setLocalAddedFriends((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <>
      {showReactions && (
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
            setShowReactions(false);
            setHoveredReaction(null);
          }}
          className="fixed inset-0 z-40 bg-transparent"
        />
      )}
      <article
        id={`post-${post.id}`}
        className={`relative ${
          showReactions ? 'z-50' : ''
        } scroll-mt-20 bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl py-3.5 sm:py-4 px-0 transition-colors`}
      >
        {post.pinned && (
          <div className="mb-2.5 px-3 sm:px-4 flex items-center gap-1.5 text-xs font-bold text-[#1877F2] dark:text-[#60A5FA]">
            <Pin className="w-3.5 h-3.5 shrink-0" />
            <span>{t.postCard.pinnedBanner}</span>
          </div>
        )}

        {/* Post Header with Clickable Profile + Exact Timestamp + 3-Dots Action Trigger */}
        <div className="px-3 sm:px-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onOpenUserProfile?.(post.author)}
              aria-label={t.userProfile.viewProfileAria(post.author)}
              className="rounded-full shrink-0 cursor-pointer hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
            >
              <UserAvatar name={post.author} avatarUrl={authorAvatar} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] flex items-center gap-1 min-w-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onOpenUserProfile?.(post.author)}
                    className="truncate text-left hover:underline cursor-pointer focus-visible:outline-none focus-visible:underline"
                  >
                    {post.author}
                  </button>
                  {post.verified && (
                    <BadgeCheck
                      aria-label={t.common.verifiedAccount}
                      className="w-4 h-4 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0"
                    />
                  )}
                  {post.feeling && (
                    <span className="text-xs font-normal text-slate-600 dark:text-[#B0B3B8]">
                      is {post.feeling.emoji}{' '}
                      <span className="font-semibold text-slate-800 dark:text-[#E4E6EB]">
                        {post.feeling.label}
                      </span>
                    </span>
                  )}
                  {post.taggedFriends && post.taggedFriends.length > 0 && (
                    <span className="text-xs font-normal text-slate-600 dark:text-[#B0B3B8]">
                      with{' '}
                      <span className="font-semibold text-slate-800 dark:text-[#E4E6EB]">
                        {post.taggedFriends.length === 1
                          ? post.taggedFriends[0]
                          : `${post.taggedFriends[0]} & ${post.taggedFriends.length - 1} ${
                              post.taggedFriends.length - 1 === 1 ? 'other' : 'others'
                            }`}
                      </span>
                    </span>
                  )}
                  {post.location && (
                    <span className="text-xs font-normal text-slate-600 dark:text-[#B0B3B8] inline-flex items-center gap-0.5">
                      <span>at</span>
                      <button
                        type="button"
                        onClick={() => onSelectLocation?.(post.location!)}
                        title={post.location}
                        className="inline-flex items-center gap-0.5 font-semibold text-slate-800 dark:text-[#E4E6EB] hover:text-[#1877F2] dark:hover:text-[#60A5FA] hover:underline cursor-pointer transition-colors"
                      >
                        <MapPin className="w-3 h-3 text-rose-500 inline shrink-0" />
                        <span>{post.location}</span>
                      </button>
                    </span>
                  )}
                </h3>
                {!isOwnPost && (
                  <FollowGlassButton
                    isFollowing={isUserFriendAdded(post.author)}
                    status={getUserFriendshipStatus(post.author)}
                    onClick={() => handleToggleReactorFriend(post.author)}
                    size="xs"
                    showIcon={false}
                    ariaLabel={t.friends.addFriendAria(
                      post.author,
                      isUserFriendAdded(post.author)
                    )}
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-[#B0B3B8] flex-wrap tabular-nums">
                <time
                  dateTime={post.createdAt}
                  title={formatExactDateTitle(post.createdAt, language)}
                >
                  {formatPostTimestamp(post.createdAt, post.time, language, nowMs)}
                </time>
                {post.privacy && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      title={
                        post.privacy === 'public'
                          ? 'Public'
                          : post.privacy === 'friends'
                          ? 'Followers'
                          : 'Only Me'
                      }
                      className="inline-flex items-center gap-1 text-slate-500 dark:text-[#B0B3B8] font-medium"
                    >
                      {post.privacy === 'public' ? (
                        <Globe className="w-3 h-3" />
                      ) : post.privacy === 'friends' ? (
                        <Users className="w-3 h-3" />
                      ) : (
                        <Lock className="w-3 h-3" />
                      )}
                      <span>
                        {post.privacy === 'public'
                          ? 'Public'
                          : post.privacy === 'friends'
                          ? 'Followers'
                          : 'Only Me'}
                      </span>
                    </span>
                  </>
                )}
                {post.edited && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      title={
                        post.editedAt
                          ? formatExactDateTitle(post.editedAt, language)
                          : undefined
                      }
                      className="text-slate-400 dark:text-[#8A8D91] font-medium"
                    >
                      {t.postCard.editedTag}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{t.common.brandName}</span>
                {post.saved && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#1877F2] dark:text-[#60A5FA] font-medium">
                      {t.postCard.savedBadge}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false);
              setShowMenuSheet(true);
            }}
            aria-label={t.postCard.optionsAria}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:text-slate-900 dark:hover:text-[#E4E6EB] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>

        {/* Post Body or Inline Edit */}
        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="mt-3 px-3 sm:px-4 space-y-2.5">
            <textarea
              ref={editInputRef}
              rows={3}
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              placeholder={t.composer.placeholder}
              aria-label={t.postCard.editPost}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-300 dark:border-[#242429] rounded-xl text-[15px] text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-400 dark:placeholder:text-[#8A8D91] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2] resize-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={!editDraft.trim() && !post.image && !post.attachment}
                className="min-h-[38px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t.postCard.editSave}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditDraft(post.text);
                  setIsEditing(false);
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold transition-colors cursor-pointer"
              >
                {t.postCard.editCancel}
              </button>
            </div>
          </form>
        ) : (
          (post.text || post.videoTitle || post.videoCategory || post.videoMood) &&
          (!post.image &&
          !(post.mediaGallery && post.mediaGallery.length > 0) &&
          post.backgroundGradient ? (
            <div
              className={`mt-3 mx-3 sm:mx-4 rounded-2xl bg-gradient-to-br ${post.backgroundGradient} min-h-[200px] sm:min-h-[235px] px-6 py-8 flex items-center justify-center shadow-sm`}
            >
              <p className="text-white font-bold text-xl sm:text-2xl leading-snug text-center whitespace-pre-wrap break-words drop-shadow-xs">
                {post.text}
              </p>
            </div>
          ) : (
            <div className="mt-3 px-3 sm:px-4 space-y-1">
              {post.videoTitle && (
                <h4 className="text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] leading-snug break-words">
                  {post.videoTitle}
                </h4>
              )}
              {(post.videoCategory || post.videoMood) && (
                <p className="text-xs font-medium text-slate-500 dark:text-[#B0B3B8]">
                  {[post.videoCategory, post.videoMood].filter(Boolean).join(' · ')}
                </p>
              )}
              {post.text && (() => {
                const isLongText = post.text.length > 95 || post.text.split('\n').length > 2;
                return (
                  <div className="relative">
                    <p
                      className={`text-[15px] leading-relaxed text-slate-800 dark:text-[#E4E6EB] whitespace-pre-wrap break-words ${
                        !isTextExpanded && isLongText ? 'line-clamp-2' : ''
                      }`}
                    >
                      {post.text}
                    </p>
                    {isLongText && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsTextExpanded((prev) => !prev);
                        }}
                        className="mt-0.5 text-xs font-bold text-theme-accent hover:underline cursor-pointer"
                      >
                        {isTextExpanded ? 'less' : '...more'}
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          ))
        )}

        {post.attachment && (
          <div className="mt-3 px-3 sm:px-4">
            {post.attachment.type === 'poll' ? (
              (() => {
                const options = post.attachment.pollOptions ?? [];
                const totalVotes = options.reduce((sum, opt) => sum + opt.votes, 0);
                return (
                  <div className="rounded-2xl border border-slate-200 dark:border-[#2A2A32] bg-slate-50/70 dark:bg-[#18181D] p-3.5 sm:p-4 space-y-3">
                    <div className="flex items-start gap-2">
                      <BarChart2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <p className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] leading-snug break-words">
                        {post.attachment.pollQuestion || 'Poll'}
                      </p>
                    </div>
                    <div className="space-y-2">
                      {options.map((opt) => {
                        const isChosen = post.pollUserVoteOptionId === opt.id;
                        const pct =
                          totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onVotePoll?.(post.id, opt.id)}
                            className={`relative w-full min-h-[42px] px-3 py-2 rounded-xl overflow-hidden text-left border transition-all cursor-pointer ${
                              isChosen
                                ? 'border-[#1877F2] bg-[#1877F2]/10 dark:bg-[#1877F2]/15'
                                : 'border-slate-200 dark:border-[#2E2E36] bg-white dark:bg-[#111114] hover:bg-slate-100 dark:hover:bg-[#202026]'
                            }`}
                          >
                            {totalVotes > 0 && (
                              <span
                                aria-hidden="true"
                                style={{ width: `${pct}%` }}
                                className="absolute inset-y-0 left-0 bg-[#1877F2]/15 transition-all duration-300"
                              />
                            )}
                            <span className="relative z-10 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-[#E4E6EB]">
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                {isChosen && (
                                  <CheckCircle2 className="w-4 h-4 text-[#1877F2] shrink-0" />
                                )}
                                <span className="truncate">{opt.text}</span>
                              </span>
                              <span className="tabular-nums text-xs font-bold text-slate-600 dark:text-[#B0B3B8] shrink-0">
                                {pct}% ({opt.votes})
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-[#8A8D91] tabular-nums">
                      {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} · Tap an option to vote
                    </p>
                  </div>
                );
              })()
            ) : (
              <MediaAttachmentPreview attachment={post.attachment} />
            )}
          </div>
        )}

        {post.mediaGallery && post.mediaGallery.length > 1 ? (
          <div className="mt-3 px-0.5 sm:px-1.5">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-950/5 dark:bg-black/40">
              {post.mediaGallery.slice(0, 4).map((mediaItem, idx) => {
                const extraCount =
                  idx === 3 && post.mediaGallery && post.mediaGallery.length > 4
                    ? post.mediaGallery.length - 4
                    : 0;
                return (
                  <div
                    key={`${post.id}-gallery-${idx}`}
                    className={`relative overflow-hidden rounded-lg sm:rounded-xl bg-slate-950 ${
                      post.mediaGallery && post.mediaGallery.length === 3 && idx === 0
                        ? 'col-span-2 aspect-[16/10]'
                        : 'aspect-[4/3]'
                    }`}
                  >
                    {mediaItem.mediaType === 'video' ? (
                      <FeedVideoPlayer
                        src={mediaItem.url}
                        localMediaId={mediaItem.localMediaId}
                        posterUrl={mediaItem.posterUrl}
                        mediaEdits={mediaItem.mediaEdits}
                        fillParent
                        onSingleTap={handleToggleMediaExpand}
                        onDoubleTap={triggerDoubleTapLike}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={handlePhotoTap}
                        aria-label={t.postCard.viewFullPhoto(post.author)}
                        className="relative w-full h-full block cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
                      >
                        <ResilientImage
                          src={mediaItem.url}
                          alt={`${t.postCard.sharedPhotoAlt(post.author)} (${idx + 1})`}
                          variant="feed"
                          localMediaId={mediaItem.localMediaId}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}

                    {extraCount > 0 && (
                      <div className="pointer-events-none absolute inset-0 bg-black/55 flex items-center justify-center">
                        <span className="text-white text-xl font-extrabold">
                          +{extraCount}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          post.image && (
            <div className="mt-3 px-0.5 sm:px-1.5">
              <div
                ref={mediaContainerRef}
                className={`relative w-full overflow-hidden rounded-xl sm:rounded-2xl bg-slate-950 transition-all duration-300 ease-out ${
                  isMediaExpanded
                    ? 'aspect-[9/16] sm:aspect-[4/5] max-h-[65vh]'
                    : 'aspect-[4/5] max-h-[48vh]'
                }`}
              >
                {post.mediaType === 'video' ? (
                  <FeedVideoPlayer
                    src={post.image}
                    localMediaId={post.localMediaId}
                    posterUrl={post.posterUrl}
                    mediaEdits={post.mediaEdits}
                    fillParent
                    onSingleTap={handleToggleMediaExpand}
                    onDoubleTap={triggerDoubleTapLike}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={handlePhotoTap}
                    aria-expanded={isMediaExpanded}
                    aria-label={t.postCard.viewFullPhoto(post.author)}
                    className="relative w-full h-full block cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950"
                    >
                      <ResilientImage
                        src={post.image}
                        alt=""
                        variant="thumb"
                        localMediaId={post.localMediaId}
                        className="w-full h-full object-cover scale-110 blur-2xl opacity-45"
                      />
                      <div className="absolute inset-0 bg-black/35" />
                    </div>
                    <ResilientImage
                      src={post.image}
                      alt={t.postCard.sharedPhotoAlt(post.author)}
                      variant="feed"
                      localMediaId={post.localMediaId}
                      className="relative z-10 w-full h-full object-contain scale-100"
                    />
                  </button>
                )}

                {heartBurstKey > 0 && (
                  <div
                    key={heartBurstKey}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
                  >
                    <div className="animate-double-tap-heart flex items-center justify-center">
                      <Heart className="w-24 h-24 text-[#FF1E42] fill-[#FF1E42] drop-shadow-[0_12px_28px_rgba(255,30,66,0.55)]" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {/* Clickable Stats Row */}
        <div className="mt-3 mx-3 sm:mx-4 pt-2.5 pb-1.5 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between text-xs text-slate-500 dark:text-[#B0B3B8] tabular-nums">
          <button
            type="button"
            onClick={() => {
              setReactionModalFilter('all');
              setIsReactionsModalOpen(true);
            }}
            aria-label={t.postCard.viewReactionsAria(post.likes)}
            className="flex items-center gap-1.5 min-h-[32px] py-1 px-1.5 -ml-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1B1B1F] hover:text-slate-900 dark:hover:text-[#E4E6EB] transition-colors cursor-pointer"
          >
            {topReactionEmojis.length > 0 && (
              <span aria-hidden="true" className="tracking-tight text-sm leading-none">
                {topReactionEmojis.join('')}
              </span>
            )}
            <span className="hover:underline font-medium">
              {t.postCard.reactionsCount(post.likes)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setIsCommentsDrawerOpen(true)}
            className="min-h-[32px] py-1 px-1.5 -mr-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1B1B1F] hover:underline cursor-pointer text-slate-500 dark:text-[#B0B3B8] hover:text-slate-800 dark:hover:text-[#E4E6EB] transition-colors"
          >
            {t.postCard.commentsCount(post.comments.length)}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="mt-1 px-3 sm:px-4 grid grid-cols-3 gap-1">
          <div
            ref={likeContainerRef}
            onPointerEnter={handleLikeMouseEnter}
            onPointerLeave={handleLikeMouseLeave}
            className="relative flex items-center"
          >
            {/* Floating 10-Reactions Pill Bar (Long-Press or Desktop Hover) */}
            {showReactions && (
              <div
                ref={reactionBarRef}
                role="group"
                aria-label={t.postCard.chooseReaction}
                data-overlay-popup="true"
                data-no-tab-swipe="true"
                onContextMenu={(e) => e.preventDefault()}
                className="animate-reaction-tray-pop absolute bottom-full left-0 pb-2 z-50 touch-none select-none touch-callout-none"
              >
                <div className="flex items-center gap-[1px] sm:gap-1 px-1.5 sm:px-2 py-1.5 rounded-full bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border border-slate-200/90 dark:border-[#2A2A30] shadow-[0_12px_32px_rgba(15,23,42,0.2)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.7)]">
                  {REACTION_OPTIONS.map((opt) => {
                    const isSelected = post.userReaction === opt.type;
                    const isHovered = hoveredReaction === opt.type;
                    const reactionLabel = t.reactions[opt.type];
                    return (
                      <button
                        key={opt.type}
                        type="button"
                        data-reaction-type={opt.type}
                        onPointerEnter={(ev) => {
                          if (ev.pointerType === 'mouse') setHoveredReaction(opt.type);
                        }}
                        onPointerLeave={(ev) => {
                          if (ev.pointerType === 'mouse') setHoveredReaction(null);
                        }}
                        onTouchStart={(e) => {
                          e.stopPropagation();
                        }}
                        onTouchEnd={(e) => {
                          e.stopPropagation();
                          if (e.cancelable) e.preventDefault();
                          selectReactionFromTray(opt.type);
                        }}
                        onClick={() => selectReactionFromTray(opt.type)}
                        onContextMenu={(e) => e.preventDefault()}
                        aria-label={reactionLabel}
                        title={reactionLabel}
                        className={`relative shrink-0 w-[28px] h-9 sm:w-9 sm:h-10 rounded-full flex items-center justify-center transition-transform duration-150 cursor-pointer select-none touch-callout-none ${
                          isHovered
                            ? 'scale-125 -translate-y-1.5 z-10'
                            : isSelected
                            ? 'bg-[#1877F2]/12 dark:bg-[#1877F2]/20 scale-105'
                            : 'hover:scale-125 hover:-translate-y-1'
                        }`}
                      >
                        {isHovered && (
                          <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-slate-900/90 dark:bg-white/95 text-white dark:text-slate-900 text-[10px] font-bold whitespace-nowrap shadow-md">
                            {reactionLabel}
                          </span>
                        )}
                        <span className="text-[20px] sm:text-[22px] leading-none pointer-events-none">
                          {opt.emoji}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onTouchStart={handleLikeTouchStart}
              onTouchMove={handleLikeTouchMove}
              onTouchEnd={handleLikeTouchEnd}
              onTouchCancel={handleLikeTouchCancel}
              onMouseDown={handleLikeMouseDown}
              onClick={handleLikeButtonClick}
              onContextMenu={(e) => e.preventDefault()}
              aria-pressed={Boolean(post.userReaction)}
              aria-expanded={showReactions}
              className={`w-full min-h-[44px] px-2 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap select-none touch-callout-none touch-manipulation ${getReactionButtonStyle(
                activeReactionMeta?.type
              )}`}
            >
              {activeReactionMeta ? (
                <>
                  <span className="text-base leading-none shrink-0">
                    {activeReactionMeta.emoji}
                  </span>
                  <span className="truncate">{t.reactions[activeReactionMeta.type]}</span>
                </>
              ) : (
                <>
                  <ThumbsUp className="w-4 h-4 shrink-0" />
                  <span>{t.postCard.like}</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsCommentsDrawerOpen(true)}
            aria-expanded={isCommentsDrawerOpen}
            className="min-h-[44px] px-2 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] hover:text-slate-900 dark:hover:text-[#E4E6EB] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>{t.postCard.comment}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] px-2 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] hover:text-slate-900 dark:hover:text-[#E4E6EB] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 shrink-0 text-[#138808] dark:text-emerald-400" />
                <span className="text-[#138808] dark:text-emerald-400">{t.postCard.copied}</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 shrink-0" />
                <span>{t.postCard.share}</span>
              </>
            )}
          </button>
        </div>
      </article>

      {/* Comment Section Bottom Sheet Drawer / Modal */}
      {isCommentsDrawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.postCard.commentsModalTitle(post.comments.length)}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setIsCommentsDrawerOpen(false);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-black/60"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] shadow-xl flex flex-col max-h-[85dvh] sm:max-h-[82vh]"
            >
              {/* Drag Handle & Sticky Header */}
              <div className="shrink-0 px-4 pt-3 pb-2.5 border-b border-slate-100 dark:border-[#242429] rounded-t-3xl sm:rounded-t-2xl">
                <div className="w-10 h-1 bg-slate-300 dark:bg-[#2A2A30] rounded-full mx-auto mb-2.5 sm:hidden" />
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                      {t.postCard.commentsModalTitle(post.comments.length)}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                      {post.author}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCommentsDrawerOpen(false)}
                    aria-label={t.common.close}
                    className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Virtualized Scrollable Comment List (FlatList - 10 items per page) */}
              <FlatList
                data={paginatedComments}
                renderItem={renderCommentItem}
                keyExtractor={commentKeyExtractor}
                initialNumToRender={COMMENTS_PAGE_SIZE}
                maxToRenderPerBatch={COMMENTS_PAGE_SIZE}
                windowSize={4}
                estimatedItemSize={76}
                itemGapPx={10}
                onEndReached={handleLoadMoreComments}
                onEndReachedThreshold={0.4}
                useWindowScroll={false}
                extraData={nowMs}
                ariaLabel={t.postCard.commentsModalTitle(post.comments.length)}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3"
                style={{ WebkitOverflowScrolling: 'touch' }}
                ListEmptyComponent={
                  <div className="py-10 text-center space-y-2">
                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-[#1B1B1F] text-slate-400 dark:text-[#B0B3B8] flex items-center justify-center mx-auto">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-[#B0B3B8]">
                      {t.postCard.noCommentsYet}
                    </p>
                  </div>
                }
                ListFooterComponent={
                  hasMoreComments ? (
                    <div className="py-2 flex items-center justify-center">
                      <Loader2 className="w-4 h-4 animate-spin text-[#1877F2]" />
                    </div>
                  ) : null
                }
              />

              {/* Sticky Comment Composer Footer (Mobile-safe flex layout, no overflow) */}
              <div className="relative z-20 shrink-0 border-t border-slate-100 dark:border-[#242429] bg-white dark:bg-[#111113] px-3 py-2.5 sm:px-4 sm:py-3 rounded-b-none sm:rounded-b-2xl">
                <form
                  onSubmit={handleCommentSubmit}
                  className="w-full max-w-full min-w-0 flex items-center gap-1.5 sm:gap-2"
                >
                  <div className="flex-1 min-w-0 flex items-center gap-1 bg-slate-100 dark:bg-[#1B1B1F] border border-transparent dark:border-[#242429] rounded-2xl px-2.5 focus-within:bg-white dark:focus-within:bg-[#1B1B1F] focus-within:border-[#1877F2] transition-colors">
                    <input
                      ref={commentInputRef}
                      type="text"
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder={t.postCard.commentPlaceholder}
                      aria-label={t.postCard.commentAria}
                      className="flex-1 w-full min-w-0 min-h-[42px] py-2 px-1 bg-transparent text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
                    />
                    <EmojiGifPicker
                      placement="top"
                      align="right"
                      compactButton
                      targetInputRef={commentInputRef}
                      onSelectEmoji={(emoji) =>
                        insertTextAtCursor(
                          commentInputRef.current,
                          commentInput,
                          emoji,
                          setCommentInput
                        )
                      }
                      onSelectAttachment={(attachment) => {
                        onAddComment(post.id, commentInput.trim(), attachment);
                        setVisibleCommentsCount((prev) => Math.max(prev, post.comments.length + 1));
                        setCommentInput('');
                      }}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!commentInput.trim()}
                    aria-label={t.common.send}
                    className="min-h-[42px] px-3 sm:px-4 py-2 rounded-xl btn-royal-glow bg-[#1877F2] disabled:bg-slate-200 dark:disabled:bg-[#1B1B1F] disabled:text-slate-400 dark:disabled:text-[#65676B] text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4 shrink-0 sm:hidden" />
                    <span className="hidden sm:inline">{t.common.send}</span>
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Post 3-Dots Bottom Sheet */}
      {showMenuSheet &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.postCard.menuTitle}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setShowMenuSheet(false);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-md bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] p-4 shadow-2xl"
            >
              <div className="w-10 h-1 bg-slate-300 dark:bg-[#2A2A30] rounded-full mx-auto mb-3 sm:hidden" />

              <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-100 dark:border-[#242429]">
                <h4 className="font-display text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.postCard.menuTitle}
                </h4>
                <button
                  type="button"
                  onClick={() => setShowMenuSheet(false)}
                  aria-label={t.common.close}
                  className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#242429]">
                {onToggleSave && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSave(post.id);
                      setShowMenuSheet(false);
                    }}
                    className="w-full min-h-[52px] px-2 py-3 flex items-center gap-3 text-left text-sm font-semibold text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                      <Bookmark
                        className={`w-4 h-4 ${
                          post.saved ? 'fill-[#1877F2] text-[#1877F2]' : 'text-slate-600 dark:text-[#E4E6EB]'
                        }`}
                      />
                    </div>
                    <span>
                      {post.saved ? t.postCard.removeSavedPost : t.postCard.savePost}
                    </span>
                  </button>
                )}

                {isOwnPost && onTogglePin && (
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePin(post.id);
                      setShowMenuSheet(false);
                    }}
                    className="w-full min-h-[52px] px-2 py-3 flex items-center gap-3 text-left text-sm font-semibold text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                      <Pin
                        className={`w-4 h-4 ${
                          post.pinned ? 'fill-[#1877F2] text-[#1877F2]' : 'text-slate-600 dark:text-[#E4E6EB]'
                        }`}
                      />
                    </div>
                    <span>{post.pinned ? t.postCard.unpinPost : t.postCard.pinPost}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void handleCopyTextLink();
                    setShowMenuSheet(false);
                  }}
                  className="w-full min-h-[52px] px-2 py-3 flex items-center gap-3 text-left text-sm font-semibold text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] rounded-xl transition-colors cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                    <Copy className="w-4 h-4 text-slate-600 dark:text-[#E4E6EB]" />
                  </div>
                  <span>{t.postCard.copyTextLink}</span>
                </button>

                {isOwnPost && onEditPost && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditDraft(post.text);
                      setIsEditing(true);
                      setShowMenuSheet(false);
                    }}
                    className="w-full min-h-[52px] px-2 py-3 flex items-center gap-3 text-left text-sm font-semibold text-slate-800 dark:text-[#E4E6EB] hover:bg-slate-50 dark:hover:bg-[#1B1B1F] rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                      <Pencil className="w-4 h-4 text-[#1877F2]" />
                    </div>
                    <span>{t.postCard.editPost}</span>
                  </button>
                )}

                {canDelete && onDeletePost && (
                  <div className="pt-1">
                    {confirmDelete ? (
                      <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                          {t.postCard.deleteConfirm}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePost(post.id);
                              setShowMenuSheet(false);
                            }}
                            className="min-h-[36px] px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                          >
                            {t.common.delete}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] text-xs font-medium cursor-pointer"
                          >
                            {t.common.cancelShort}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="w-full min-h-[52px] px-2 py-3 flex items-center gap-3 text-left text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-full bg-red-50 dark:bg-red-950/50 flex items-center justify-center shrink-0">
                          <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" />
                        </div>
                        <span>{t.postCard.deletePost}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Reactions List Modal */}
      {isReactionsModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.postCard.reactionsModalTitle}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
                setIsReactionsModalOpen(false);
              }}
              aria-hidden="true"
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: 10 }}
              className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111113] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-[#242429] shadow-2xl flex flex-col max-h-[85dvh] sm:max-h-[82vh]"
            >
              {/* Drag Handle & Sticky Header */}
              <div className="shrink-0 px-4 pt-3 pb-2.5 border-b border-slate-100 dark:border-[#242429] rounded-t-3xl sm:rounded-t-2xl">
                <div className="w-10 h-1 bg-slate-300 dark:bg-[#2A2A30] rounded-full mx-auto mb-2.5 sm:hidden" />
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                      {t.postCard.reactionsModalTitle} ({post.likes})
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                      {post.author}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReactionsModalOpen(false)}
                    aria-label={t.common.close}
                    className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Reaction Filter Pills */}
                {availableReactionTabs.length > 0 && (
                  <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    <button
                      type="button"
                      onClick={() => setReactionModalFilter('all')}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                        reactionModalFilter === 'all'
                          ? 'bg-[#1877F2] text-white'
                          : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200 dark:hover:bg-[#2A2A30]'
                      }`}
                    >
                      {t.postCard.allReactionsTab} ({post.likes})
                    </button>
                    {availableReactionTabs.map((tab) => {
                      const active = reactionModalFilter === tab.type;
                      return (
                        <button
                          key={tab.type}
                          type="button"
                          onClick={() => setReactionModalFilter(tab.type)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                            active
                              ? 'bg-[#1877F2] text-white'
                              : 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200 dark:hover:bg-[#2A2A30]'
                          }`}
                        >
                          <span className="text-sm leading-none">{tab.emoji}</span>
                          <span className="tabular-nums">{tab.count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scrollable Reactor List */}
              <div
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 space-y-2"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                {visibleReactors.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-[#1B1B1F] text-slate-400 dark:text-[#B0B3B8] flex items-center justify-center mx-auto">
                      <ThumbsUp className="w-5 h-5" />
                    </div>
                    <p className="text-sm text-slate-500 dark:text-[#B0B3B8]">
                      {t.postCard.noReactionsYet}
                    </p>
                  </div>
                ) : (
                  visibleReactors.map((reactor) => {
                    const emojiMeta = REACTION_OPTIONS.find((r) => r.type === reactor.reaction);
                    const isAdded = !reactor.isSelf && isUserFriendAdded(reactor.name);
                    return (
                      <div
                        key={reactor.id}
                        className="flex items-center justify-between gap-3 py-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsReactionsModalOpen(false);
                            onOpenUserProfile?.(reactor.name);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                        >
                          <div className="relative shrink-0">
                            <UserAvatar
                              name={reactor.name}
                              avatarUrl={reactor.isSelf ? currentUserAvatarUrl : null}
                              sizeClass="w-10 h-10"
                              textClass="text-sm"
                            />
                            <span
                              aria-label={t.reactions[reactor.reaction]}
                              className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white dark:bg-[#111113] border border-slate-200 dark:border-[#242429] flex items-center justify-center text-[11px] leading-none shadow-xs"
                            >
                              {emojiMeta?.emoji ?? '👍'}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] flex items-center gap-1 truncate group-hover:underline">
                              <span className="truncate">{reactor.name}</span>
                              {reactor.verified && (
                                <BadgeCheck className="w-3.5 h-3.5 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0" />
                              )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                              {reactor.isSelf
                                ? `${t.postCard.youLabel} · ${t.reactions[reactor.reaction]}`
                                : reactor.city
                                ? `${reactor.city} · ${t.reactions[reactor.reaction]}`
                                : t.reactions[reactor.reaction]}
                            </p>
                          </div>
                        </button>

                        {!reactor.isSelf && (
                          <FollowGlassButton
                            isFollowing={isAdded}
                            status={getUserFriendshipStatus(reactor.name)}
                            onClick={() =>
                              handleToggleReactorFriend(reactor.name, reactor.city)
                            }
                            size="sm"
                            ariaLabel={t.friends.addFriendAria(reactor.name, isAdded)}
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

    </>
  );
}

function arePostCardPropsEqual(prev: PostCardProps, next: PostCardProps): boolean {
  return (
    prev.post === next.post &&
    prev.currentUserName === next.currentUserName &&
    prev.currentUserAvatarUrl === next.currentUserAvatarUrl &&
    prev.isAdmin === next.isAdmin &&
    prev.friends === next.friends &&
    prev.friendRequests === next.friendRequests &&
    prev.onReactPost === next.onReactPost &&
    prev.onDoubleTapLike === next.onDoubleTapLike &&
    prev.onAddComment === next.onAddComment &&
    prev.onToggleSave === next.onToggleSave &&
    prev.onTogglePin === next.onTogglePin &&
    prev.onEditPost === next.onEditPost &&
    prev.onDeletePost === next.onDeletePost &&
    prev.onOpenUserProfile === next.onOpenUserProfile &&
    prev.onToggleFriendByName === next.onToggleFriendByName
  );
}

export const PostCard = memo(PostCardImpl, arePostCardPropsEqual);
