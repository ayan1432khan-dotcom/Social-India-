import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Film, Loader2, Plus, Search, SlidersHorizontal, Upload, Users, Video, X } from 'lucide-react';
import { DISCOVER_VIDEO_POOL, buildSampleReactionUsers } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Friend,
  FriendRequestItem,
  MediaAttachment,
  MediaVisualEdits,
  Post,
  ProEditorMediaSlot,
  ReactionType,
} from '../types';
import { MAX_VIDEO_BYTES, VIDEO_ACCEPT, isSupportedVideoFile } from '../utils/cameraStream';
import { persistMediaAsset } from '../utils/mediaPersistence';
import { MediaUploadError } from '../utils/mediaUpload';
import { FlatList } from './FlatList';
import { PostCard } from './PostCard';

const REELS_PAGE_SIZE = 10;

type VideoFeedFilter = 'for_you' | 'following';

type VideoCategoryKey =
  | 'all'
  | 'funny_comedy'
  | 'sad_emotional'
  | 'songs_music'
  | 'qawwali_sufi'
  | 'news_trending'
  | 'motivation'
  | 'tech';

interface VideoCategoryOption {
  key: VideoCategoryKey;
  label: string;
  matchTerms: string[];
}

const VIDEO_CATEGORY_OPTIONS: VideoCategoryOption[] = [
  { key: 'all', label: 'All', matchTerms: [] },
  {
    key: 'funny_comedy',
    label: 'Funny & Comedy',
    matchTerms: ['funny', 'comedy', 'joke', 'jokes', 'hasya', 'masti', 'meme', 'laugh', 'humor'],
  },
  {
    key: 'sad_emotional',
    label: 'Sad & Emotional',
    matchTerms: ['sad', 'emotional', 'udaas', 'dard', 'shayari', 'broken', 'heartbreak', 'nostalgic'],
  },
  {
    key: 'songs_music',
    label: 'Songs & Music',
    matchTerms: ['song', 'songs', 'music', 'gaana', 'melody', 'lofi', 'unplugged', 'bollywood', 'guitar'],
  },
  {
    key: 'qawwali_sufi',
    label: 'Qawwali & Sufi',
    matchTerms: ['qawwali', 'sufi', 'mehfil', 'kalam', 'devotional', 'sukoon', 'spiritual'],
  },
  {
    key: 'news_trending',
    label: 'News & Trending',
    matchTerms: ['news', 'trending', 'headline', 'breaking', 'viral', 'update', 'report'],
  },
  {
    key: 'motivation',
    label: 'Motivation',
    matchTerms: ['motivation', 'motivational', 'inspire', 'inspiration', 'success', 'mindset', 'fitness'],
  },
  {
    key: 'tech',
    label: 'Tech',
    matchTerms: ['tech', 'technology', 'coding', 'ai', '5g', 'startup', 'gadgets', 'developer'],
  },
];

const VIDEO_SYNONYM_GROUPS: string[][] = [
  ['sad', 'emotional', 'udaas', 'dard', 'shayari', 'broken', 'heartbreak', 'pain', 'lonely', 'dukhi'],
  ['funny', 'comedy', 'joke', 'jokes', 'hasya', 'masti', 'meme', 'memes', 'chutkule', 'laugh', 'humor', 'lol'],
  ['song', 'songs', 'music', 'gaana', 'gane', 'melody', 'lofi', 'bollywood', 'unplugged', 'singer', 'guitar', 'romantic'],
  ['qawwali', 'sufi', 'mehfil', 'kalam', 'khawaja', 'devotional', 'spiritual', 'sukoon', 'naat', 'bhajan'],
  ['news', 'trending', 'headline', 'breaking', 'update', 'viral', 'samachar', 'report', 'bulletins'],
  ['motivation', 'motivational', 'inspire', 'inspiration', 'success', 'fitness', 'mindset', 'goals', 'discipline'],
  ['tech', 'technology', 'coding', 'ai', '5g', 'gadget', 'gadgets', 'startup', 'developer', 'digital'],
];

const LOCAL_VIDEO_VISUALS: { video: string; poster: string; moodHint: string }[] = [
  {
    video: '/videos/rooftop_evening.mp4',
    poster: '/src/assets/images/story_rooftop_evening_1796404701977.jpg',
    moodHint: 'Evening Vibes',
  },
  {
    video: '/videos/coffee_books.mp4',
    poster: '/src/assets/images/story_coffee_books_1796404702573.jpg',
    moodHint: 'Soulful Mood',
  },
  {
    video: '/videos/street_food.mp4',
    poster: '/src/assets/images/reel_street_food_market_1796405905729.jpg',
    moodHint: 'Desi Buzz',
  },
  {
    video: '/videos/monsoon_train.mp4',
    poster: '/src/assets/images/reel_monsoon_train_window_1796405906652.jpg',
    moodHint: 'Monsoon Journey',
  },
  {
    video: '/videos/city_skyline.mp4',
    poster: '/src/assets/images/profile_cover_skyline_1796404045298.jpg',
    moodHint: 'Trending City',
  },
  {
    video: '/videos/mountain_morning.mp4',
    poster: '/src/assets/images/story_mountain_morning_1796404701627.jpg',
    moodHint: 'Fresh Energy',
  },
  {
    video: '/videos/chai_vibes.mp4',
    poster: '/src/assets/images/post_chai_workspace_1796404046703.jpg',
    moodHint: 'Creator Studio',
  },
  {
    video: '/videos/park_walk.mp4',
    poster: '/src/assets/images/post_weather_park_1796404045283.jpg',
    moodHint: 'Morning Calm',
  },
];

function getExpandedSearchTokens(query: string): string[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const rawTokens = clean.split(/[\s,#]+/).filter((token) => token.length > 0);
  const expanded = new Set<string>(rawTokens);
  for (const token of rawTokens) {
    for (const group of VIDEO_SYNONYM_GROUPS) {
      if (group.some((word) => word.includes(token) || token.includes(word))) {
        for (const synonym of group) {
          expanded.add(synonym);
        }
      }
    }
  }
  return Array.from(expanded);
}

function getPostSearchableText(post: Post): string {
  return [
    post.videoTitle,
    post.videoCategory,
    post.videoMood,
    post.text,
    post.author,
    post.location,
    ...(post.hashtags ?? []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function matchesVideoCategory(post: Post, categoryKey: VideoCategoryKey): boolean {
  if (categoryKey === 'all') return true;
  const option = VIDEO_CATEGORY_OPTIONS.find((opt) => opt.key === categoryKey);
  if (!option) return true;
  if ((post.videoCategory ?? '').toLowerCase() === option.label.toLowerCase()) {
    return true;
  }
  const haystack = getPostSearchableText(post);
  return option.matchTerms.some((term) => haystack.includes(term));
}

function pickVisualForQuery(queryLower: string, variantIndex: number) {
  if (/qawwali|sufi|mehfil|song|music|gaana|melody/.test(queryLower)) {
    return variantIndex === 0 ? LOCAL_VIDEO_VISUALS[0] : LOCAL_VIDEO_VISUALS[7];
  }
  if (/sad|emotional|shayari|dard|udaas|rain|monsoon/.test(queryLower)) {
    return variantIndex === 0 ? LOCAL_VIDEO_VISUALS[1] : LOCAL_VIDEO_VISUALS[3];
  }
  if (/funny|comedy|joke|meme|masti|chaat|food/.test(queryLower)) {
    return variantIndex === 0 ? LOCAL_VIDEO_VISUALS[2] : LOCAL_VIDEO_VISUALS[6];
  }
  if (/news|trending|viral|tech|ai|5g|coding/.test(queryLower)) {
    return variantIndex === 0 ? LOCAL_VIDEO_VISUALS[4] : LOCAL_VIDEO_VISUALS[6];
  }
  if (/motivation|fitness|gym|success|morning|travel/.test(queryLower)) {
    return variantIndex === 0 ? LOCAL_VIDEO_VISUALS[5] : LOCAL_VIDEO_VISUALS[7];
  }
  const hash = Array.from(queryLower).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return LOCAL_VIDEO_VISUALS[(hash + variantIndex * 3) % LOCAL_VIDEO_VISUALS.length];
}

function toTitleCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function buildDynamicSearchVideos(
  query: string,
  categoryKey: VideoCategoryKey
): Post[] {
  const clean = query.trim();
  if (!clean) return [];
  const lower = clean.toLowerCase();
  const titleQuery = toTitleCase(clean);
  const tagSlug = lower.replace(/[^a-z0-9\u0900-\u097f]+/g, '');
  const categoryObj = VIDEO_CATEGORY_OPTIONS.find((opt) => opt.key === categoryKey);
  const categoryLabel =
    categoryKey !== 'all' && categoryObj
      ? categoryObj.label
      : /sad|emotional|shayari|dard/.test(lower)
      ? 'Sad & Emotional'
      : /funny|comedy|joke|meme/.test(lower)
      ? 'Funny & Comedy'
      : /qawwali|sufi|mehfil/.test(lower)
      ? 'Qawwali & Sufi'
      : /song|music|gaana|lofi/.test(lower)
      ? 'Songs & Music'
      : /news|trending|viral/.test(lower)
      ? 'News & Trending'
      : /tech|ai|coding|5g/.test(lower)
      ? 'Tech'
      : /motivation|success|fitness/.test(lower)
      ? 'Motivation'
      : 'Trending Watch';

  const baseId =
    900000 +
    (Array.from(lower).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7) % 80000);

  const templates = [
    {
      author: 'Arjun Mehta',
      verified: true,
      time: '18 mins ago',
      title: `${titleQuery} — Best India Featured Short`,
      mood: `${titleQuery} · Trending`,
      text: `Watch the latest curated ${titleQuery} video on Social India Watch. 🎬✨ #${tagSlug || 'trending'} #socialindia`,
      likes: 184,
      reactions: { love: 96, fire: 48, like: 40 },
    },
    {
      author: 'Anjali Verma',
      verified: true,
      time: '42 mins ago',
      title: `Top ${titleQuery} Moments & Desi Vibes`,
      mood: `${titleQuery} · Popular`,
      text: `Handpicked ${titleQuery} clip loved by creators across India right now! 🔥🇮🇳 #${tagSlug || 'watch'} #india`,
      likes: 139,
      reactions: { like: 64, love: 52, wow: 23 },
    },
  ];

  return templates.map((tpl, idx) => {
    const visual = pickVisualForQuery(lower, idx);
    const id = baseId + idx;
    return {
      id,
      author: tpl.author,
      verified: tpl.verified,
      time: tpl.time,
      createdAt: new Date(Date.now() - (idx + 1) * 15 * 60_000).toISOString(),
      videoTitle: tpl.title,
      videoCategory: categoryLabel,
      videoMood: tpl.mood,
      hashtags: [tagSlug ? `#${tagSlug}` : '#trending', '#socialindia'],
      text: tpl.text,
      image: visual.video,
      mediaType: 'video',
      posterUrl: visual.poster,
      likes: tpl.likes,
      liked: false,
      userReaction: null,
      reactions: tpl.reactions,
      reactionUsers: buildSampleReactionUsers(id, tpl.author, tpl.reactions, tpl.likes),
      saved: false,
      comments: [],
    };
  });
}

interface ReelsViewProps {
  posts: Post[];
  friends?: Friend[];
  friendRequests?: FriendRequestItem[];
  currentUserName: string;
  currentUserId?: string;
  currentUserAvatarUrl?: string;
  userCity?: string;
  isAdmin?: boolean;
  searchQuery?: string;
  externalReelVideoUrl?: string | null;
  externalReelVideoFile?: Blob | File | null;
  onClearExternalReelVideo?: () => void;
  // === START: NOTIFICATION ROUTING ===
  focusedReelId?: number | string | null;
  onClearFocusedReel?: () => void;
  // === END: NOTIFICATION ROUTING ===
  onCreateVideoPost: (
    caption: string,
    mediaUrl: string,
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
  onOpenVideoCamera?: () => void;
  onReactPost: (postId: number, reaction: ReactionType) => void;
  onDoubleTapLike?: (postId: number) => void;
  onAddComment: (
    postId: number,
    commentText: string,
    attachment?: MediaAttachment
  ) => void;
  onToggleSave: (postId: number) => void;
  onTogglePin?: (postId: number) => void;
  onEditPost: (postId: number, newText: string) => void;
  onDeletePost: (postId: number) => void;
  onOpenUserProfile?: (userName: string) => void;
  onToggleFriendByName?: (userName: string, city?: string) => void;
  onVotePoll?: (postId: number, optionId: string) => void;
  onSelectLocation?: (location: string) => void;
  onOpenProEditor?: (media: ProEditorMediaSlot) => void;
}

function getPostTimestampMs(post: Post): number {
  if (post.createdAt) {
    const parsed = Date.parse(post.createdAt);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return post.id;
}

function formatVideoSizeMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ReelsView({
  posts,
  friends = [],
  friendRequests = [],
  currentUserName,
  currentUserId,
  currentUserAvatarUrl,
  isAdmin = false,
  searchQuery = '',
  externalReelVideoUrl,
  externalReelVideoFile,
  onClearExternalReelVideo,
  focusedReelId,
  onClearFocusedReel,
  onCreateVideoPost,
  onShowToast,
  onOpenVideoCamera,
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
  onOpenProEditor,
}: ReelsViewProps) {
  const { t } = useLanguage();
  const [videoFilter, setVideoFilter] = useState<VideoFeedFilter>('for_you');
  const [videoSearchQuery, setVideoSearchQuery] = useState('');
  const [selectedVideoCategory, setSelectedVideoCategory] =
    useState<VideoCategoryKey>('all');
  const [localVideoOverrides, setLocalVideoOverrides] = useState<Record<number, Post>>({});
  const [hiddenVideoIds, setHiddenVideoIds] = useState<number[]>([]);
  const [visibleReelCount, setVisibleReelCount] = useState<number>(REELS_PAGE_SIZE);
  const [isCreating, setIsCreating] = useState(false);
  const [caption, setCaption] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<Blob | File | null>(null);
  const [videoMediaEdits, setVideoMediaEdits] = useState<MediaVisualEdits | undefined>(undefined);
  const [videoPosterUrl, setVideoPosterUrl] = useState<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeFocusedReelId, setActiveFocusedReelId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const combinedSearchQuery = (videoSearchQuery || searchQuery).trim();
  const normalizedQuery = combinedSearchQuery.toLowerCase();

  const followedAuthors = useMemo(() => {
    const names = new Set<string>();
    for (const friend of friends) {
      if (friend.added) {
        names.add(friend.name.trim().toLowerCase());
      }
    }
    return names;
  }, [friends]);

  const postsById = useMemo(() => {
    const map = new Map<number, Post>();
    for (const p of posts) {
      map.set(p.id, p);
    }
    return map;
  }, [posts]);

  const hiddenIdSet = useMemo(() => new Set(hiddenVideoIds), [hiddenVideoIds]);

  // Merge user video posts + curated Discover Video Pool (deduplicated, posts priority)
  const mergedVideoLibrary = useMemo(() => {
    const userVideos = posts.filter((post) => post.mediaType === 'video' && Boolean(post.image));
    const mergedMap = new Map<number, Post>();
    for (const v of userVideos) {
      mergedMap.set(v.id, v);
    }
    for (const poolVideo of DISCOVER_VIDEO_POOL) {
      if (!mergedMap.has(poolVideo.id) && !hiddenIdSet.has(poolVideo.id)) {
        mergedMap.set(poolVideo.id, localVideoOverrides[poolVideo.id] ?? poolVideo);
      }
    }
    return Array.from(mergedMap.values());
  }, [posts, hiddenIdSet, localVideoOverrides]);

  // Filter by Following/For You, Category Pill, and Smart Keyword/Synonym Search
  const videoPosts = useMemo(() => {
    const expandedTokens = getExpandedSearchTokens(combinedSearchQuery);
    const directQuery = normalizedQuery;

    const filtered = mergedVideoLibrary
      .filter((post) => {
        if (videoFilter === 'following') {
          return followedAuthors.has(post.author.trim().toLowerCase());
        }
        return true;
      })
      .filter((post) => matchesVideoCategory(post, selectedVideoCategory))
      .filter((post) => {
        if (!directQuery) return true;
        const haystack = getPostSearchableText(post);
        if (haystack.includes(directQuery)) return true;
        return expandedTokens.some((token) => haystack.includes(token));
      })
      .sort((a, b) => getPostTimestampMs(b) - getPostTimestampMs(a));

    if (
      directQuery &&
      videoFilter === 'for_you' &&
      filtered.length < 2
    ) {
      const generated = buildDynamicSearchVideos(
        combinedSearchQuery,
        selectedVideoCategory
      )
        .filter((item) => !hiddenIdSet.has(item.id))
        .map((item) => localVideoOverrides[item.id] ?? item);

      const seenIds = new Set(filtered.map((item) => item.id));
      for (const gen of generated) {
        if (!seenIds.has(gen.id)) {
          filtered.push(gen);
          seenIds.add(gen.id);
        }
      }
    }

    return filtered;
  }, [
    mergedVideoLibrary,
    videoFilter,
    followedAuthors,
    selectedVideoCategory,
    combinedSearchQuery,
    normalizedQuery,
    hiddenIdSet,
    localVideoOverrides,
  ]);

  const videoLookupMap = useMemo(() => {
    const map = new Map<number, Post>();
    for (const v of videoPosts) {
      map.set(v.id, v);
    }
    return map;
  }, [videoPosts]);

  useEffect(() => {
    setVisibleReelCount(REELS_PAGE_SIZE);
  }, [videoFilter, normalizedQuery, selectedVideoCategory]);

  const paginatedVideoPosts = useMemo(
    () => videoPosts.slice(0, visibleReelCount),
    [videoPosts, visibleReelCount]
  );

  const hasMoreReels = visibleReelCount < videoPosts.length;

  const handleLoadMoreReels = useCallback(() => {
    setVisibleReelCount((prev) =>
      prev >= videoPosts.length ? prev : Math.min(videoPosts.length, prev + REELS_PAGE_SIZE)
    );
  }, [videoPosts.length]);

  const handleVideoReact = useCallback(
    (postId: number, reaction: ReactionType) => {
      if (postsById.has(postId)) {
        onReactPost(postId, reaction);
        return;
      }
      const sourcePost = localVideoOverrides[postId] ?? videoLookupMap.get(postId);
      if (!sourcePost) return;
      setLocalVideoOverrides((prev) => {
        const current = prev[postId] ?? sourcePost;
        const nextReactions = { ...(current.reactions ?? {}) };
        let nextLikes = current.likes;
        let nextReaction: ReactionType | null = reaction;

        if (current.userReaction === reaction) {
          nextReaction = null;
          nextLikes = Math.max(0, nextLikes - 1);
          nextReactions[reaction] = Math.max(0, (nextReactions[reaction] ?? 1) - 1);
        } else if (current.userReaction) {
          nextReactions[current.userReaction] = Math.max(
            0,
            (nextReactions[current.userReaction] ?? 1) - 1
          );
          nextReactions[reaction] = (nextReactions[reaction] ?? 0) + 1;
        } else {
          nextLikes += 1;
          nextReactions[reaction] = (nextReactions[reaction] ?? 0) + 1;
        }

        return {
          ...prev,
          [postId]: {
            ...current,
            likes: nextLikes,
            liked: nextReaction !== null,
            userReaction: nextReaction,
            reactions: nextReactions,
          },
        };
      });
    },
    [postsById, onReactPost, localVideoOverrides, videoLookupMap]
  );

  const handleVideoDoubleTapLike = useCallback(
    (postId: number) => {
      if (postsById.has(postId)) {
        if (onDoubleTapLike) {
          onDoubleTapLike(postId);
        } else {
          onReactPost(postId, 'love');
        }
        return;
      }
      const sourcePost = localVideoOverrides[postId] ?? videoLookupMap.get(postId);
      if (!sourcePost || sourcePost.userReaction) return;
      handleVideoReact(postId, 'love');
    },
    [postsById, onDoubleTapLike, onReactPost, localVideoOverrides, videoLookupMap, handleVideoReact]
  );

  const handleVideoAddComment = useCallback(
    (postId: number, commentText: string, attachment?: MediaAttachment) => {
      if (postsById.has(postId)) {
        onAddComment(postId, commentText, attachment);
        return;
      }
      const sourcePost = localVideoOverrides[postId] ?? videoLookupMap.get(postId);
      if (!sourcePost) return;
      const newComment = {
        id: `vc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: currentUserName,
        text: commentText,
        time: 'Just now',
        createdAt: new Date().toISOString(),
        attachment,
      };
      setLocalVideoOverrides((prev) => {
        const current = prev[postId] ?? sourcePost;
        return {
          ...prev,
          [postId]: {
            ...current,
            comments: [...current.comments, newComment],
          },
        };
      });
    },
    [postsById, onAddComment, localVideoOverrides, videoLookupMap, currentUserName]
  );

  const handleVideoToggleSave = useCallback(
    (postId: number) => {
      if (postsById.has(postId)) {
        onToggleSave(postId);
        return;
      }
      const sourcePost = localVideoOverrides[postId] ?? videoLookupMap.get(postId);
      if (!sourcePost) return;
      setLocalVideoOverrides((prev) => {
        const current = prev[postId] ?? sourcePost;
        return {
          ...prev,
          [postId]: {
            ...current,
            saved: !current.saved,
          },
        };
      });
    },
    [postsById, onToggleSave, localVideoOverrides, videoLookupMap]
  );

  const handleVideoDelete = useCallback(
    (postId: number) => {
      if (postsById.has(postId)) {
        onDeletePost(postId);
      }
      setHiddenVideoIds((prev) => (prev.includes(postId) ? prev : [...prev, postId]));
    },
    [postsById, onDeletePost]
  );

  const reelKeyExtractor = useCallback((post: Post) => String(post.id), []);

  const renderReelItem = useCallback(
    ({ item: post }: { item: Post }) => (
      <PostCard
        post={post}
        currentUserName={currentUserName}
        currentUserId={currentUserId}
        currentUserAvatarUrl={currentUserAvatarUrl}
        isAdmin={isAdmin}
        friends={friends}
        friendRequests={friendRequests}
        onReactPost={handleVideoReact}
        onDoubleTapLike={handleVideoDoubleTapLike}
        onAddComment={handleVideoAddComment}
        onToggleSave={handleVideoToggleSave}
        onTogglePin={onTogglePin}
        onEditPost={onEditPost}
        onDeletePost={handleVideoDelete}
        onOpenUserProfile={onOpenUserProfile}
        onToggleFriendByName={onToggleFriendByName}
        onVotePoll={onVotePoll}
        onSelectLocation={onSelectLocation}
      />
    ),
    [
      currentUserName,
      currentUserId,
      currentUserAvatarUrl,
      isAdmin,
      friends,
      friendRequests,
      handleVideoReact,
      handleVideoDoubleTapLike,
      handleVideoAddComment,
      handleVideoToggleSave,
      onTogglePin,
      onEditPost,
      handleVideoDelete,
      onOpenUserProfile,
      onToggleFriendByName,
      onVotePoll,
      onSelectLocation,
    ]
  );

  useEffect(() => {
    if (externalReelVideoUrl) {
      setVideoUrl(externalReelVideoUrl);
      setVideoFile(externalReelVideoFile ?? null);
      setVideoMediaEdits(undefined);
      setVideoPosterUrl(undefined);
      setError(null);
      setIsCreating(true);
      onClearExternalReelVideo?.();
    }
  }, [externalReelVideoUrl, externalReelVideoFile, onClearExternalReelVideo]);

  // === START: NOTIFICATION ROUTING ===
  useEffect(() => {
    if (focusedReelId === null || focusedReelId === undefined) return;
    setVideoFilter('for_you');
    const targetPost = mergedVideoLibrary.find(
      (p) =>
        p.mediaType === 'video' &&
        Boolean(p.image) &&
        String(p.id) === String(focusedReelId)
    );
    if (targetPost) {
      setActiveFocusedReelId(targetPost.id);
    } else {
      onShowToast?.(t.notifications.contentUnavailableToast);
    }
    onClearFocusedReel?.();
  }, [
    focusedReelId,
    mergedVideoLibrary,
    onClearFocusedReel,
    onShowToast,
    t.notifications.contentUnavailableToast,
  ]);

  const activeFocusedReelPost = useMemo(
    () =>
      activeFocusedReelId !== null
        ? mergedVideoLibrary.find(
            (p) =>
              p.id === activeFocusedReelId &&
              p.mediaType === 'video' &&
              Boolean(p.image)
          ) ?? null
        : null,
    [activeFocusedReelId, mergedVideoLibrary]
  );

  useEffect(() => {
    if (!activeFocusedReelPost) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveFocusedReelId(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeFocusedReelPost]);
  // === END: NOTIFICATION ROUTING ===

  useEffect(() => {
    if (!isCreating) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isUploading) {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isCreating, isUploading, videoUrl]);

  const handleCloseModal = () => {
    if (isUploading) return;
    if (videoUrl && videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoUrl);
    }
    setIsCreating(false);
    setCaption('');
    setVideoUrl(null);
    setVideoFile(null);
    setVideoMediaEdits(undefined);
    setVideoPosterUrl(undefined);
    setError(null);
  };

  const handleOpenUploadModal = () => {
    setError(null);
    setIsCreating(true);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isSupportedVideoFile(file)) {
      setError(t.reels.mediaTypeError);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_VIDEO_BYTES) {
      setError(t.reels.mediaSizeError);
      e.target.value = '';
      return;
    }

    if (videoUrl && videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoUrl);
    }

    setError(null);
    setVideoUrl(URL.createObjectURL(file));
    setVideoFile(file);
    setVideoMediaEdits(undefined);
    setVideoPosterUrl(undefined);
    setIsCreating(true);
    e.target.value = '';
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isUploading) return;

    if (!videoUrl && !videoFile) {
      setError(t.reels.videoRequired);
      return;
    }

    let finalUrl = videoUrl ?? '';
    let localMediaId: string | undefined;
    let posterUrl: string | undefined = videoPosterUrl;

    const isAlreadyPersisted =
      finalUrl.startsWith('/api/media/') || finalUrl.startsWith('idb://');

    if (videoFile && !isAlreadyPersisted) {
      setIsUploading(true);
      setUploadProgress(0);
      setError(null);
      try {
        const persisted = await persistMediaAsset(videoFile, 'video', setUploadProgress);
        finalUrl = persisted.url;
        localMediaId = persisted.localMediaId || undefined;
        posterUrl = persisted.posterUrl || posterUrl;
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
    }

    if (videoUrl && videoUrl.startsWith('blob:')) {
      URL.revokeObjectURL(videoUrl);
    }

    onCreateVideoPost(caption.trim(), finalUrl, {
      localMediaId,
      posterUrl,
      mediaEdits: videoMediaEdits,
    });
    setCaption('');
    setVideoUrl(null);
    setVideoFile(null);
    setVideoMediaEdits(undefined);
    setVideoPosterUrl(undefined);
    setError(null);
    setIsCreating(false);
  };

  return (
    <>
      <section aria-label={t.reels.sectionLabel} className="space-y-3">
        {/* Compact Single-Row Watch Header + Smart Search & Mood/Category Filters */}
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded-lg bg-[#1877F2]/10 dark:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Film className="w-4 h-4" />
              </div>
              <h2 className="font-display text-base sm:text-[17px] font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                {t.reels.title}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenVideoCamera && (
                <button
                  type="button"
                  onClick={onOpenVideoCamera}
                  aria-label={t.reels.recordCameraBtn}
                  className="h-9 px-3 rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5 text-[#E41E3F] shrink-0" />
                  <span>{t.reels.recordShortBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenUploadModal}
                aria-label={t.reels.addBtn}
                className="h-9 px-3.5 rounded-full btn-royal-glow text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{t.reels.uploadShortBtn}</span>
              </button>
            </div>
          </div>

          {/* Dedicated Smart Video Search Bar */}
          <div className="relative flex items-center" data-no-tab-swipe="true">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 w-4 h-4 text-slate-400 dark:text-[#8A8D91]"
            />
            <input
              type="text"
              value={videoSearchQuery}
              onChange={(e) => setVideoSearchQuery(e.target.value)}
              placeholder="Search videos: Sad, Funny, Comedy, Song, Qawwali, News..."
              aria-label="Search videos"
              className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-full bg-slate-100 dark:bg-[#1B1B1F] border border-slate-200/80 dark:border-[#2A2A32] text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#8A8D91] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/35 focus:border-[#1877F2] transition-all"
            />
            {videoSearchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setVideoSearchQuery('')}
                aria-label="Clear video search"
                className="absolute right-1.5 min-h-[36px] min-w-[36px] rounded-full text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-200/80 dark:hover:bg-[#2A2A32] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Scrollable Quick-Filter Category Pills */}
          <div
            data-no-tab-swipe="true"
            role="group"
            aria-label="Video categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none' }}
          >
            {VIDEO_CATEGORY_OPTIONS.map((cat) => {
              const active = selectedVideoCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedVideoCategory(cat.key)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'btn-royal-glow'
                      : 'border border-slate-200/80 dark:border-[#2A2A32] bg-slate-50 dark:bg-[#1B1B1F] text-slate-700 dark:text-[#E4E6EB] hover:bg-slate-200/70 dark:hover:bg-[#2A2A32]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* For You & Following Feed Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label={t.reels.sectionLabel}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={videoFilter === 'for_you'}
              onClick={() => setVideoFilter('for_you')}
              className={`h-9 px-4 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                videoFilter === 'for_you'
                  ? 'btn-royal-glow'
                  : 'bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm text-slate-700 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
              }`}
            >
              {t.reels.forYouTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={videoFilter === 'following'}
              onClick={() => setVideoFilter('following')}
              className={`h-9 px-4 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                videoFilter === 'following'
                  ? 'btn-royal-glow'
                  : 'bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm text-slate-700 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F]'
              }`}
            >
              {t.reels.followingTab}
            </button>
          </div>

          {(combinedSearchQuery || selectedVideoCategory !== 'all') && (
            <p className="text-xs font-medium text-slate-500 dark:text-[#B0B3B8] tabular-nums shrink-0">
              {videoPosts.length} {videoPosts.length === 1 ? 'video' : 'videos'}
            </p>
          )}
        </div>

        {/* Synchronized Virtualized Video Feed (FlatList - 10 items per page) */}
        <FlatList
          data={paginatedVideoPosts}
          renderItem={renderReelItem}
          keyExtractor={reelKeyExtractor}
          initialNumToRender={REELS_PAGE_SIZE}
          maxToRenderPerBatch={REELS_PAGE_SIZE}
          windowSize={3}
          estimatedItemSize={520}
          itemGapPx={16}
          onEndReached={handleLoadMoreReels}
          onEndReachedThreshold={0.45}
          useWindowScroll
          ariaLabel={t.reels.sectionLabel}
          ListEmptyComponent={
            <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 sm:p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#1877F2]/10 dark:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center mx-auto mb-3">
                {videoFilter === 'following' && !combinedSearchQuery ? (
                  <Users className="w-7 h-7" />
                ) : (
                  <Video className="w-7 h-7" />
                )}
              </div>
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
                {combinedSearchQuery
                  ? t.reels.noSearchReels(combinedSearchQuery)
                  : videoFilter === 'following'
                  ? t.reels.followingEmptyTitle
                  : t.reels.noReels}
              </p>
              {!combinedSearchQuery && (
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B0B3B8] mt-1 max-w-sm mx-auto leading-relaxed">
                  {videoFilter === 'following'
                    ? t.reels.followingEmptyHint
                    : t.reels.noReelsHint}
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {videoFilter === 'following' ? (
                  <button
                    type="button"
                    onClick={() => setVideoFilter('for_you')}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl btn-royal-glow text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>{t.reels.switchToForYouBtn}</span>
                  </button>
                ) : selectedVideoCategory !== 'all' || videoSearchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVideoCategory('all');
                      setVideoSearchQuery('');
                    }}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl btn-royal-glow text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Show All Videos</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleOpenUploadModal}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl btn-royal-glow text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>{t.reels.uploadFirstBtn}</span>
                    </button>
                    {onOpenVideoCamera && (
                      <button
                        type="button"
                        onClick={onOpenVideoCamera}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Camera className="w-4 h-4 text-[#E41E3F] shrink-0" />
                        <span>{t.reels.recordCameraBtn}</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          }
          ListFooterComponent={
            hasMoreReels ? (
              <div className="py-4 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#1877F2]" />
              </div>
            ) : null
          }
        />
      </section>

      {isCreating &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.reels.modalTitle}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          >
            <div
              onClick={handleCloseModal}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <div className="relative z-10 w-full max-w-md bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
                  {t.reels.modalTitle}
                </h3>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  aria-label={t.common.close}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div className="relative h-56 rounded-xl overflow-hidden border border-slate-200 dark:border-[#242429] bg-slate-950 flex items-center justify-center">
                  {videoUrl ? (
                    <video
                      src={videoUrl}
                      controls
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <div className="px-6 text-center space-y-2">
                      <Film className="w-9 h-9 text-[#1877F2] mx-auto" />
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {t.reels.emptyPreviewPlaceholder}
                      </p>
                    </div>
                  )}

                  {videoFile && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-semibold tabular-nums">
                      {formatVideoSizeMb(videoFile.size)}
                    </span>
                  )}

                  {onOpenProEditor && videoUrl && (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() =>
                        onOpenProEditor({
                          source: 'reel',
                          mediaUrl: videoUrl,
                          mediaFile: videoFile,
                          mediaType: 'video',
                          caption,
                          mediaEdits: videoMediaEdits,
                          onApplyEdits: (updated) => {
                            if (videoUrl.startsWith('blob:') && updated.mediaUrl !== videoUrl) {
                              URL.revokeObjectURL(videoUrl);
                            }
                            setVideoUrl(updated.mediaUrl);
                            if (updated.mediaFile !== undefined) {
                              setVideoFile(updated.mediaFile);
                            }
                            if (updated.mediaEdits !== undefined) {
                              setVideoMediaEdits(updated.mediaEdits);
                            }
                            if (updated.caption !== undefined) {
                              setCaption(updated.caption);
                            }
                            if (updated.posterUrl) {
                              setVideoPosterUrl(updated.posterUrl);
                            }
                          },
                        })
                      }
                      className="absolute top-3 right-3 min-h-[34px] px-3 py-1 rounded-full bg-slate-900/85 hover:bg-slate-900 disabled:opacity-50 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF9933]" />
                      <span>{t.common.edit}</span>
                    </button>
                  )}

                  <div className="absolute bottom-3 right-3 flex items-center gap-2">
                    {onOpenVideoCamera && (
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => {
                          handleCloseModal();
                          onOpenVideoCamera();
                        }}
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/15 shadow-sm cursor-pointer"
                      >
                        <Camera className="w-4 h-4 text-[#E41E3F]" />
                        <span>{t.common.camera}</span>
                      </button>
                    )}

                    <label className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/95 dark:bg-[#111113]/95 text-slate-900 dark:text-[#E4E6EB] text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer">
                      <Video className="w-4 h-4 text-[#1877F2]" />
                      <span>{t.reels.chooseMedia}</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={VIDEO_ACCEPT}
                        disabled={isUploading}
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reelCaption"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#B0B3B8] mb-1.5"
                  >
                    {t.reels.captionLabel}
                  </label>
                  <input
                    id="reelCaption"
                    type="text"
                    value={caption}
                    disabled={isUploading}
                    onChange={(e) => {
                      setCaption(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={t.reels.captionPlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-[#1B1B1F] border border-slate-200 dark:border-[#242429] rounded-xl text-sm text-slate-900 dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 focus:border-[#1877F2]"
                  />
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
                    onClick={handleCloseModal}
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
                      {isUploading ? t.composer.uploadingStatus(uploadProgress) : t.reels.postBtn}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* === START: NOTIFICATION ROUTING === Focused Reel Player Modal */}
      {activeFocusedReelPost &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.reels.title}
            style={{ zIndex: 9999 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4"
          >
            <div
              onClick={() => setActiveFocusedReelId(null)}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <div className="relative z-10 w-full max-w-lg max-h-[92dvh] flex flex-col bg-white dark:bg-[#111113] rounded-2xl border border-slate-200 dark:border-[#242429] shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-[#242429] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Film className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
                    {t.reels.title} · {activeFocusedReelPost.author}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveFocusedReelId(null)}
                  aria-label={t.common.close}
                  className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 dark:text-[#B0B3B8] hover:bg-slate-100 dark:hover:bg-[#1B1B1F] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-y-auto p-3 sm:p-4">
                <PostCard
                  post={activeFocusedReelPost}
                  currentUserName={currentUserName}
                  currentUserId={currentUserId}
                  currentUserAvatarUrl={currentUserAvatarUrl}
                  isAdmin={isAdmin}
                  friends={friends}
                  friendRequests={friendRequests}
                  onReactPost={handleVideoReact}
                  onDoubleTapLike={handleVideoDoubleTapLike}
                  onAddComment={handleVideoAddComment}
                  onToggleSave={handleVideoToggleSave}
                  onTogglePin={onTogglePin}
                  onEditPost={onEditPost}
                  onDeletePost={(postId) => {
                    handleVideoDelete(postId);
                    setActiveFocusedReelId(null);
                  }}
                  onOpenUserProfile={(name) => {
                    setActiveFocusedReelId(null);
                    onOpenUserProfile?.(name);
                  }}
                  onToggleFriendByName={onToggleFriendByName}
                  onVotePoll={onVotePoll}
                  onSelectLocation={(loc) => {
                    setActiveFocusedReelId(null);
                    onSelectLocation?.(loc);
                  }}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* === END: NOTIFICATION ROUTING === */}
    </>
  );
}
