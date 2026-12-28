import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Film,
  FileText,
  Hash,
  Heart,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Friend, FriendRequestItem, Post, StoryItem, User } from '../types';
import { getFriendshipStateForUser } from '../utils/friendships';
import { formatPostTimestamp } from '../utils/timeFormat';
import { EmojiGifPicker, insertTextAtCursor } from './EmojiGifPicker';
import { FollowGlassButton } from './FollowGlassButton';
import { ResilientImage } from './ResilientImage';
import { UserAvatar } from './UserAvatar';

export type GlobalSearchFilter = 'all' | 'people' | 'videos' | 'posts' | 'hashtags';

interface GlobalSearchOverlayProps {
  isOpen: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onClose: () => void;
  currentUser: User;
  friends: Friend[];
  friendRequests?: FriendRequestItem[];
  posts: Post[];
  stories: StoryItem[];
  onSelectPerson: (name: string) => void;
  onSelectPost: (post: Post) => void;
  onToggleFriendByName?: (name: string, city?: string) => void;
}

interface PersonEntry {
  name: string;
  city?: string;
  mutualCount?: number;
  added: boolean;
  isSelf: boolean;
  verified?: boolean;
  avatarUrl?: string | null;
}

interface HashtagEntry {
  tag: string;
  count: number;
}

const CURATED_INDIAN_TOPIC_TAGS = [
  'SocialIndia',
  'Patna',
  'Bihar',
  'India',
  'Chai',
  'Monsoon',
  'Travel',
  'Food',
  'Tech',
  'Cricket',
  'Music',
  'Photography',
];

export function GlobalSearchOverlay({
  isOpen,
  query,
  onQueryChange,
  onClose,
  currentUser,
  friends,
  friendRequests = [],
  posts,
  stories,
  onSelectPerson,
  onSelectPost,
  onToggleFriendByName,
}: GlobalSearchOverlayProps) {
  const { language, t } = useLanguage();
  const [filter, setFilter] = useState<GlobalSearchFilter>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose]);

  const rawQuery = query.trim();
  const normalizedQuery = rawQuery.toLowerCase();
  const keywordQuery = normalizedQuery.replace(/^[@#]+/, '');

  const allPeople = useMemo<PersonEntry[]>(() => {
    const map = new Map<string, PersonEntry>();

    map.set(currentUser.name.toLowerCase(), {
      name: currentUser.name,
      city: currentUser.city,
      added: false,
      isSelf: true,
      verified: currentUser.verified,
      avatarUrl: currentUser.avatarUrl,
    });

    for (const f of friends) {
      const key = f.name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: f.name,
          city: f.city,
          mutualCount: f.mutualCount,
          added: f.added,
          isSelf: false,
        });
      }
    }

    for (const p of posts) {
      const key = p.author.toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: p.author,
          added: false,
          isSelf: p.author === currentUser.name,
          verified: p.verified,
        });
      } else if (p.verified && !existing.verified) {
        existing.verified = true;
      }
    }

    for (const s of stories) {
      const key = s.author.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: s.author,
          added: false,
          isSelf: s.author === currentUser.name,
        });
      }
    }

    return Array.from(map.values());
  }, [currentUser, friends, posts, stories]);

  const allHashtags = useMemo<HashtagEntry[]>(() => {
    const tagSet = new Map<string, string>();
    const hashtagRegex = /#([\p{L}\p{N}_]{2,32})/gu;

    const collect = (text: string) => {
      let match: RegExpExecArray | null;
      while ((match = hashtagRegex.exec(text)) !== null) {
        const clean = match[1];
        if (clean && !tagSet.has(clean.toLowerCase())) {
          tagSet.set(clean.toLowerCase(), clean);
        }
      }
    };

    posts.forEach((p) => collect(p.text));
    stories.forEach((s) => collect(s.caption));

    for (const topic of CURATED_INDIAN_TOPIC_TAGS) {
      if (!tagSet.has(topic.toLowerCase())) {
        tagSet.set(topic.toLowerCase(), topic);
      }
    }

    const entries: HashtagEntry[] = [];
    tagSet.forEach((displayTag, lowerTag) => {
      const count = posts.filter((p) => {
        const txt = `${p.text} ${p.author}`.toLowerCase();
        return txt.includes(`#${lowerTag}`) || txt.includes(lowerTag);
      }).length;
      if (count > 0 || rawQuery.startsWith('#')) {
        entries.push({ tag: displayTag, count });
      }
    });

    return entries.sort((a, b) => b.count - a.count);
  }, [posts, stories, rawQuery]);

  const matchedPeople = useMemo(() => {
    if (!keywordQuery) return allPeople.slice(0, 6);
    return allPeople.filter(
      (person) =>
        person.name.toLowerCase().includes(keywordQuery) ||
        (person.city && person.city.toLowerCase().includes(keywordQuery))
    );
  }, [allPeople, keywordQuery]);

  const matchedVideos = useMemo(() => {
    const videoList = posts.filter((p) => p.mediaType === 'video' && Boolean(p.image));
    if (!keywordQuery) return videoList.slice(0, 6);
    return videoList.filter(
      (p) =>
        p.author.toLowerCase().includes(keywordQuery) ||
        p.text.toLowerCase().includes(keywordQuery)
    );
  }, [posts, keywordQuery]);

  const matchedPosts = useMemo(() => {
    const postList = posts.filter((p) => p.mediaType !== 'video');
    if (!keywordQuery) return postList.slice(0, 8);
    return postList.filter(
      (p) =>
        p.author.toLowerCase().includes(keywordQuery) ||
        p.text.toLowerCase().includes(keywordQuery)
    );
  }, [posts, keywordQuery]);

  const matchedHashtags = useMemo(() => {
    if (!keywordQuery) return allHashtags.slice(0, 10);
    const filtered = allHashtags.filter((item) =>
      item.tag.toLowerCase().includes(keywordQuery)
    );
    if (
      rawQuery.startsWith('#') &&
      keywordQuery.length >= 2 &&
      !filtered.some((item) => item.tag.toLowerCase() === keywordQuery)
    ) {
      const exactCount = posts.filter((p) =>
        p.text.toLowerCase().includes(keywordQuery)
      ).length;
      return [{ tag: rawQuery.slice(1), count: exactCount }, ...filtered];
    }
    return filtered;
  }, [allHashtags, keywordQuery, rawQuery, posts]);

  const matchedHashtagPosts = useMemo(() => {
    if (filter !== 'hashtags' || !keywordQuery) return [];
    return posts.filter((p) => {
      const text = p.text.toLowerCase();
      return text.includes(`#${keywordQuery}`) || text.includes(keywordQuery);
    });
  }, [filter, keywordQuery, posts]);

  if (!isOpen || typeof document === 'undefined') return null;

  const filterPills: { id: GlobalSearchFilter; label: string }[] = [
    { id: 'all', label: language === 'en' ? 'All' : 'सभी' },
    { id: 'people', label: language === 'en' ? 'People' : 'लोग' },
    { id: 'videos', label: language === 'en' ? 'Videos' : 'वीडियो' },
    { id: 'posts', label: language === 'en' ? 'Posts' : 'पोस्ट' },
    { id: 'hashtags', label: '#Hashtags' },
  ];

  const showPeople = filter === 'all' || filter === 'people';
  const showVideos = filter === 'all' || filter === 'videos';
  const showPosts = filter === 'all' || filter === 'posts';
  const showHashtags = filter === 'all' || filter === 'hashtags';

  const hasAnyResults =
    (showPeople && matchedPeople.length > 0) ||
    (showVideos && matchedVideos.length > 0) ||
    (showPosts && matchedPosts.length > 0) ||
    (showHashtags && matchedHashtags.length > 0);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.search}
      style={{ zIndex: 9998 }}
      className="fixed inset-0 z-[9998] flex items-start justify-center sm:pt-6 sm:px-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-2xl h-[100dvh] sm:h-auto sm:min-h-[440px] sm:max-h-[86dvh] bg-white dark:bg-[#111113] sm:border sm:border-slate-200 dark:sm:border-[#242429] sm:rounded-3xl shadow-2xl flex flex-col"
      >
        {/* Top Live Search Bar */}
        <div className="relative z-20 shrink-0 px-3.5 sm:px-5 pt-3.5 pb-3 border-b border-slate-100 dark:border-[#242429] space-y-3 bg-white dark:bg-[#111113] sm:rounded-t-3xl">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label={t.nav.closeSearch}
              className="min-h-[42px] min-w-[42px] rounded-full bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-[#F0F2F5] dark:bg-[#1B1B1F] border border-transparent focus-within:border-[#1877F2] rounded-full pl-3.5 pr-1.5">
              <Search className="w-4 h-4 text-slate-500 dark:text-[#A1A1AA] shrink-0" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                aria-label={t.nav.searchPlaceholder}
                className="flex-1 min-w-0 min-h-[42px] bg-transparent text-sm text-slate-900 dark:text-[#F4F4F5] placeholder:text-slate-500 dark:placeholder:text-[#A1A1AA] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search"
                  className="w-7 h-7 rounded-full bg-slate-200/80 dark:bg-[#2A2A30] text-slate-600 dark:text-[#D4D4D8] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <EmojiGifPicker
                placement="bottom"
                align="right"
                compactButton
                targetInputRef={inputRef}
                onSelectEmoji={(emoji) =>
                  insertTextAtCursor(inputRef.current, query, emoji, onQueryChange)
                }
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div
            role="tablist"
            aria-label="Search filters"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {filterPills.map((pill) => {
              const isActive = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setFilter(pill.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'btn-royal-glow'
                      : 'bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#D4D4D8] border border-slate-200/70 dark:border-[#242429]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Real-Time Results */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-5">
          {!hasAnyResults ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-[#1B1B1F] text-slate-400 dark:text-[#71717A] flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-[#E4E6EB]">
                {language === 'en'
                  ? `No matches found for "${rawQuery}"`
                  : `"${rawQuery}" के लिए कोई परिणाम नहीं मिला`}
              </p>
              {rawQuery && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-xs font-semibold text-slate-800 dark:text-[#E4E6EB] cursor-pointer"
                >
                  {t.feed.resetSearch}
                </button>
              )}
            </div>
          ) : (
            <>
              {/* People Results */}
              {showPeople && matchedPeople.length > 0 && (
                <section aria-label="People results" className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-[#A1A1AA] px-1">
                    <Users className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span>{language === 'en' ? 'People' : 'लोग'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{matchedPeople.length}</span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-[#242429] rounded-2xl border border-slate-200/80 dark:border-[#242429] bg-slate-50/50 dark:bg-[#09090B]/60 overflow-hidden">
                    {matchedPeople.map((person) => (
                      <div
                        key={person.name}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-white dark:hover:bg-[#1B1B1F] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectPerson(person.name);
                          }}
                          className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                        >
                          <UserAvatar
                            name={person.name}
                            avatarUrl={person.avatarUrl}
                            sizeClass="w-10 h-10"
                            textClass="text-sm"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5] flex items-center gap-1 truncate">
                              <span className="truncate">{person.name}</span>
                              {person.verified && (
                                <BadgeCheck className="w-4 h-4 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0" />
                              )}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-[#A1A1AA] truncate tabular-nums">
                              {person.isSelf
                                ? language === 'en'
                                  ? 'You'
                                  : 'आप'
                                : [
                                    person.city,
                                    person.mutualCount
                                      ? t.sidebar.mutualFriends(person.mutualCount)
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ') || 'Social India'}
                            </p>
                          </div>
                        </button>

                        {!person.isSelf && onToggleFriendByName && (
                          <FollowGlassButton
                            isFollowing={Boolean(person.added)}
                            status={getFriendshipStateForUser(
                              currentUser.name,
                              person.name,
                              friends,
                              friendRequests
                            )}
                            onClick={() => onToggleFriendByName(person.name, person.city)}
                            size="sm"
                            ariaLabel={t.friends.addFriendAria(
                              person.name,
                              Boolean(person.added)
                            )}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Hashtags Results */}
              {showHashtags && matchedHashtags.length > 0 && (
                <section aria-label="Hashtag results" className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-[#A1A1AA] px-1">
                    <Hash className="w-3.5 h-3.5 text-[#FF9933]" />
                    <span>#Hashtags</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {matchedHashtags.map((item) => (
                      <button
                        key={item.tag}
                        type="button"
                        onClick={() => {
                          onQueryChange(`#${item.tag}`);
                          setFilter('all');
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] border border-slate-200/70 dark:border-[#242429] text-xs font-semibold text-slate-800 dark:text-[#F4F4F5] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span className="text-[#1877F2] dark:text-[#60A5FA]">
                          #{item.tag}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-[#A1A1AA] tabular-nums">
                          {item.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  {filter === 'hashtags' && matchedHashtagPosts.length > 0 && (
                    <div className="pt-2 space-y-2">
                      {matchedHashtagPosts.map((post) => (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectPost(post);
                          }}
                          className="w-full p-3 rounded-2xl border border-slate-200/80 dark:border-[#242429] bg-slate-50/50 dark:bg-[#09090B]/60 hover:bg-white dark:hover:bg-[#1B1B1F] flex items-center gap-3 text-left transition-colors cursor-pointer"
                        >
                          <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-[#1B1B1F] overflow-hidden shrink-0 flex items-center justify-center">
                            {post.mediaType === 'video' ? (
                              post.posterUrl ? (
                                <img
                                  src={post.posterUrl}
                                  alt={post.author}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Film className="w-5 h-5 text-[#1877F2]" />
                              )
                            ) : post.image ? (
                              <ResilientImage
                                src={post.image}
                                alt={post.author}
                                variant="thumb"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <FileText className="w-5 h-5 text-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-[#F4F4F5] truncate">
                              {post.author}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-[#A1A1AA] line-clamp-2 mt-0.5">
                              {post.text || (post.mediaType === 'video' ? 'Video Reel' : 'Photo Post')}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Videos Results */}
              {showVideos && matchedVideos.length > 0 && (
                <section aria-label="Video results" className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-[#A1A1AA] px-1">
                    <Film className="w-3.5 h-3.5 text-[#E41E3F]" />
                    <span>{language === 'en' ? 'Videos' : 'वीडियो'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{matchedVideos.length}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {matchedVideos.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectPost(post);
                        }}
                        className="p-2.5 rounded-2xl border border-slate-200/80 dark:border-[#242429] bg-slate-50/50 dark:bg-[#09090B]/60 hover:bg-white dark:hover:bg-[#1B1B1F] flex items-center gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="relative w-14 h-16 rounded-xl bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                          {post.posterUrl ? (
                            <img
                              src={post.posterUrl}
                              alt={post.author}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Film className="w-5 h-5 text-white/80" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-[#F4F4F5] truncate">
                            {post.author}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-[#A1A1AA] line-clamp-2 mt-0.5">
                            {post.text || t.shareSheet.videoFallbackCaption}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#71717A] flex items-center gap-1 tabular-nums">
                            <Heart className="w-3 h-3 text-[#E41E3F] fill-[#E41E3F]" />
                            <span>{post.likes}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {formatPostTimestamp(post.createdAt, post.time, language)}
                            </span>
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Posts Results */}
              {showPosts && matchedPosts.length > 0 && (
                <section aria-label="Post results" className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-[#A1A1AA] px-1">
                    <FileText className="w-3.5 h-3.5 text-[#138808] dark:text-emerald-400" />
                    <span>{language === 'en' ? 'Posts' : 'पोस्ट'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{matchedPosts.length}</span>
                  </div>
                  <div className="space-y-2">
                    {matchedPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectPost(post);
                        }}
                        className="w-full p-3 rounded-2xl border border-slate-200/80 dark:border-[#242429] bg-slate-50/50 dark:bg-[#09090B]/60 hover:bg-white dark:hover:bg-[#1B1B1F] flex items-center gap-3 text-left transition-colors cursor-pointer"
                      >
                        {post.image ? (
                          <ResilientImage
                            src={post.image}
                            alt={post.author}
                            variant="thumb"
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-200/70 dark:bg-[#1B1B1F] flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-slate-500 dark:text-[#A1A1AA]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-bold text-slate-900 dark:text-[#F4F4F5] truncate">
                              {post.author}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span className="text-slate-500 dark:text-[#A1A1AA] tabular-nums shrink-0">
                              {formatPostTimestamp(post.createdAt, post.time, language)}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#D4D4D8] line-clamp-2 mt-0.5">
                            {post.text || t.shareSheet.postFallbackCaption}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
