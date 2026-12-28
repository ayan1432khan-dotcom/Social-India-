import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BadgeCheck, Search, Sparkles, UserCheck, Users, X } from 'lucide-react';
import {
  COMMUNITY_SUGGESTED_PROFILES,
  getAvatarColor,
  getInitial,
} from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { Friend, FriendRequestItem, Post, StoryItem } from '../types';
import { getFriendshipStateForUser } from '../utils/friendships';
import { EmojiGifPicker, insertTextAtCursor } from './EmojiGifPicker';
import { FollowGlassButton } from './FollowGlassButton';

interface FollowPeopleViewProps {
  currentUserName: string;
  friends: Friend[];
  friendRequests?: FriendRequestItem[];
  posts: Post[];
  stories: StoryItem[];
  globalSearchQuery?: string;
  onBack: () => void;
  onToggleFollowByName: (userName: string, city?: string) => void;
  onOpenUserProfile: (userName: string) => void;
  onOpenFriends?: () => void;
}

interface UnfollowedCandidate {
  name: string;
  city: string;
  mutualCount: number;
  verified?: boolean;
  isAdded: boolean;
}

export function FollowPeopleView({
  currentUserName,
  friends,
  friendRequests = [],
  posts,
  stories,
  globalSearchQuery = '',
  onBack,
  onToggleFollowByName,
  onOpenUserProfile,
  onOpenFriends,
}: FollowPeopleViewProps) {
  const { t } = useLanguage();
  const [localQuery, setLocalQuery] = useState('');
  const [transitioningUsers, setTransitioningUsers] = useState<
    Record<string, 'followed' | 'fading'>
  >({});
  const timersRef = useRef<number[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const allCandidates = useMemo<UnfollowedCandidate[]>(() => {
    const map = new Map<string, UnfollowedCandidate>();
    const selfLower = currentUserName.trim().toLowerCase();

    for (const f of friends) {
      const key = f.name.trim().toLowerCase();
      if (!key || key === selfLower) continue;
      map.set(key, {
        name: f.name,
        city: f.city || 'India',
        mutualCount: f.mutualCount || 3,
        isAdded: f.added,
      });
    }

    for (const profile of COMMUNITY_SUGGESTED_PROFILES) {
      const key = profile.name.trim().toLowerCase();
      if (!key || key === selfLower) continue;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: profile.name,
          city: profile.city || 'India',
          mutualCount: profile.mutualCount ?? 4,
          verified: profile.verified,
          isAdded: false,
        });
      } else {
        if (profile.verified) existing.verified = true;
        if (!existing.city && profile.city) existing.city = profile.city;
      }
    }

    for (const p of posts) {
      const key = p.author.trim().toLowerCase();
      if (!key || key === selfLower) continue;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: p.author,
          city: 'India',
          mutualCount: 3,
          verified: p.verified,
          isAdded: false,
        });
      } else if (p.verified) {
        existing.verified = true;
      }
    }

    for (const s of stories) {
      const key = s.author.trim().toLowerCase();
      if (!key || key === selfLower) continue;
      if (!map.has(key)) {
        map.set(key, {
          name: s.author,
          city: 'India',
          mutualCount: 2,
          isAdded: false,
        });
      }
    }

    return Array.from(map.values());
  }, [currentUserName, friends, posts, stories]);

  const unfollowedUsers = useMemo(() => {
    const query = (localQuery || globalSearchQuery).trim().toLowerCase();
    return allCandidates.filter((person) => {
      const key = person.name.toLowerCase();
      const isTransitioning = Boolean(transitioningUsers[key]);
      if (person.isAdded && !isTransitioning) return false;
      if (!query) return true;
      return (
        person.name.toLowerCase().includes(query) ||
        person.city.toLowerCase().includes(query)
      );
    });
  }, [allCandidates, globalSearchQuery, localQuery, transitioningUsers]);

  const remainingUnfollowedCount = useMemo(
    () => allCandidates.filter((p) => !p.isAdded).length,
    [allCandidates]
  );

  const handleFollowClick = (person: UnfollowedCandidate) => {
    onToggleFollowByName(person.name, person.city);
  };

  const activeQuery = (localQuery || globalSearchQuery).trim();

  return (
    <section aria-label={t.followPeople.sectionLabel} className="space-y-3">
      {/* Top Bar with Back Button + Title */}
      <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-900 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{t.followPeople.backBtn}</span>
          </button>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-[#E4E6EB] truncate">
              {t.followPeople.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
              {t.followPeople.subtitle}
            </p>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-theme-tint text-[11px] font-bold tabular-nums whitespace-nowrap shrink-0">
            {t.followPeople.availableCount(remainingUnfollowedCount)}
          </span>
        </div>

        {/* Local Quick Search */}
        <div className="relative flex items-center gap-1.5 bg-[#F0F2F5] dark:bg-[#1B1B1F] border border-transparent focus-within:border-[#1877F2] rounded-xl pl-3 pr-1.5">
          <Search className="w-4 h-4 text-slate-500 dark:text-[#B0B3B8] shrink-0" />
          <input
            ref={searchInputRef}
            type="search"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={t.followPeople.searchPlaceholder}
            aria-label={t.followPeople.searchPlaceholder}
            className="flex-1 min-w-0 min-h-[40px] bg-transparent text-xs sm:text-sm text-slate-900 dark:text-[#E4E6EB] placeholder:text-slate-500 dark:placeholder:text-[#B0B3B8] focus:outline-none"
          />
          {localQuery && (
            <button
              type="button"
              onClick={() => setLocalQuery('')}
              aria-label={t.followPeople.resetSearchBtn}
              className="w-6 h-6 rounded-full bg-slate-200/80 dark:bg-[#2A2A30] text-slate-600 dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <EmojiGifPicker
            placement="bottom"
            align="right"
            compactButton
            targetInputRef={searchInputRef}
            onSelectEmoji={(emoji) =>
              insertTextAtCursor(
                searchInputRef.current,
                localQuery,
                emoji,
                setLocalQuery
              )
            }
          />
        </div>
      </div>

      {/* Unfollowed Users List */}
      {unfollowedUsers.length === 0 ? (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1877F2]/10 dark:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
            {activeQuery ? <Search className="w-6 h-6" /> : <UserCheck className="w-6 h-6" />}
          </div>
          <div className="space-y-1">
            <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#E4E6EB]">
              {activeQuery
                ? t.followPeople.emptySearch(activeQuery)
                : t.followPeople.emptyTitle}
            </p>
            {!activeQuery && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-[#B0B3B8] max-w-sm mx-auto">
                {t.followPeople.emptySub}
              </p>
            )}
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            {activeQuery ? (
              <button
                type="button"
                onClick={() => setLocalQuery('')}
                className="min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.followPeople.resetSearchBtn}
              </button>
            ) : (
              onOpenFriends && (
                <button
                  type="button"
                  onClick={onOpenFriends}
                  className="min-h-[42px] px-4 py-2 rounded-xl btn-royal-glow text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>{t.followPeople.viewFriendsBtn}</span>
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl divide-y divide-zinc-200/80 dark:divide-[#242429] overflow-hidden">
          {unfollowedUsers.map((person) => {
            const reqStatus = getFriendshipStateForUser(
              currentUserName,
              person.name,
              friends,
              friendRequests
            );

            return (
              <div
                key={person.name}
                className="p-4 flex items-center justify-between gap-3 min-h-[72px] transition-all duration-200"
              >
                <button
                  type="button"
                  onClick={() => onOpenUserProfile(person.name)}
                  aria-label={t.userProfile.viewProfileAria(person.name)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-base shrink-0 ${getAvatarColor(
                      person.name
                    )}`}
                    aria-hidden="true"
                  >
                    {getInitial(person.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:underline flex items-center gap-1 truncate">
                      <span className="truncate">{person.name}</span>
                      {person.verified && (
                        <BadgeCheck
                          aria-label={t.common.verifiedAccount}
                          className="w-4 h-4 text-[#1877F2] fill-[#1877F2] stroke-white shrink-0"
                        />
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums truncate flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#FF9933] shrink-0" />
                      <span>{t.friends.mutualFriends(person.mutualCount)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{person.city}</span>
                    </p>
                  </div>
                </button>

                <FollowGlassButton
                  isFollowing={reqStatus === 'friends'}
                  status={reqStatus}
                  onClick={() => handleFollowClick(person)}
                  size="md"
                  showIcon
                  followLabel={t.userProfile.addFriendBtn}
                  ariaLabel={t.friends.addFriendAria(
                    person.name,
                    reqStatus === 'friends'
                  )}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
