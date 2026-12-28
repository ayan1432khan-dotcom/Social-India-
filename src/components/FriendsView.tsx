import { Check, Clock, UserPlus, Users, X } from 'lucide-react';
import { getAvatarColor, getInitial } from '../data/initialData';
import { useLanguage } from '../i18n/LanguageContext';
import { Friend, FriendRequestItem } from '../types';
import { FollowGlassButton } from './FollowGlassButton';
import { UserAvatar } from './UserAvatar';

interface FriendsViewProps {
  friends: Friend[];
  incomingRequests?: FriendRequestItem[];
  outgoingRequests?: FriendRequestItem[];
  searchQuery?: string;
  onToggleFriend: (friendId: number) => void;
  onAcceptRequest?: (requestId: string) => void;
  onDeclineRequest?: (requestId: string) => void;
  onCancelRequest?: (requestId: string) => void;
  onOpenUserProfile?: (userName: string) => void;
  onOpenFollowPeople?: () => void;
}

export function FriendsView({
  friends,
  incomingRequests = [],
  outgoingRequests = [],
  searchQuery = '',
  onToggleFriend,
  onAcceptRequest,
  onDeclineRequest,
  onCancelRequest,
  onOpenUserProfile,
  onOpenFollowPeople,
}: FriendsViewProps) {
  const { language, t } = useLanguage();
  const isHindi = language === 'hi';

  const addedFriends = friends.filter((f) => f.added);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleFriends = addedFriends.filter((f) => {
    if (!normalizedQuery) return true;
    return (
      f.name.toLowerCase().includes(normalizedQuery) ||
      f.city.toLowerCase().includes(normalizedQuery)
    );
  });

  const visibleIncoming = incomingRequests.filter((req) => {
    if (req.status !== 'pending') return false;
    if (!normalizedQuery) return true;
    return (
      req.fromUserName.toLowerCase().includes(normalizedQuery) ||
      (req.fromCity || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const visibleOutgoing = outgoingRequests.filter((req) => {
    if (req.status !== 'pending') return false;
    if (!normalizedQuery) return true;
    return (
      req.toUserName.toLowerCase().includes(normalizedQuery) ||
      (req.toCity || '').toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <section aria-label={t.friends.sectionLabel} className="space-y-3">
      <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB] truncate">
              {t.friends.title}
            </h2>
            {visibleIncoming.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#E41E3F] text-white text-[11px] font-bold tabular-nums">
                {visibleIncoming.length}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
            <span>{t.friends.myFriendsTab(addedFriends.length)}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span>{t.friends.connectedSub(addedFriends.length)}</span>
          </p>
        </div>

        {onOpenFollowPeople && (
          <button
            type="button"
            onClick={onOpenFollowPeople}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
            <span>{t.friends.discoverPeopleBtn}</span>
          </button>
        )}
      </div>

      {/* Incoming Friend Requests */}
      {visibleIncoming.length > 0 && (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200/80 dark:border-[#242429] flex items-center justify-between gap-2 bg-blue-50/50 dark:bg-[#1877F2]/10">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#1877F2] dark:text-[#60A5FA]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB]">
                {isHindi ? 'फ्रेंड रिक्वेस्ट्स' : 'Friend Requests'}
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#1877F2] text-white text-[11px] font-bold tabular-nums">
              {visibleIncoming.length}
            </span>
          </div>

          <div className="divide-y divide-zinc-200/80 dark:divide-[#242429]">
            {visibleIncoming.map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenUserProfile?.(req.fromUserName)}
                  aria-label={t.userProfile.viewProfileAria(req.fromUserName)}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                >
                  <UserAvatar
                    name={req.fromUserName}
                    avatarUrl={req.fromAvatarUrl}
                    sizeClass="w-11 h-11"
                    textClass="text-base"
                  />
                  <div className="min-w-0">
                    <h4 className="text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:underline truncate">
                      {req.fromUserName}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 truncate">
                      {req.fromCity || 'India'} ·{' '}
                      {isHindi ? 'आपको फ्रेंड रिक्वेस्ट भेजी है' : 'Sent you a friend request'}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAcceptRequest?.(req.id)}
                    className="flex-1 sm:flex-initial min-h-[38px] px-4 py-1.5 rounded-xl btn-royal-glow text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.notifications.acceptBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclineRequest?.(req.id)}
                    className="flex-1 sm:flex-initial min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.notifications.declineBtn}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sent / Outgoing Pending Friend Requests */}
      {visibleOutgoing.length > 0 && (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200/80 dark:border-[#242429] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-[#B0B3B8]">
                {isHindi ? 'भेजी गई रिक्वेस्ट्स' : 'Sent Requests'}
              </h3>
            </div>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {visibleOutgoing.length}
            </span>
          </div>
          <div className="divide-y divide-zinc-200/80 dark:divide-[#242429]">
            {visibleOutgoing.map((req) => (
              <div
                key={req.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenUserProfile?.(req.toUserName)}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                >
                  <UserAvatar
                    name={req.toUserName}
                    sizeClass="w-10 h-10"
                    textClass="text-sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:underline truncate">
                      {req.toUserName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#B0B3B8] truncate">
                      {req.toCity || 'India'} · {t.userProfile.requestSentBtn}
                    </p>
                  </div>
                </button>
                {onCancelRequest && (
                  <button
                    type="button"
                    onClick={() => onCancelRequest(req.id)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.common.cancelShort}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {visibleFriends.length === 0 ? (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#1877F2]/10 dark:bg-[#1877F2]/20 text-[#1877F2] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-[#E4E6EB]">
            {searchQuery
              ? t.friends.noSearchFriends(searchQuery)
              : t.friends.noAddedFriends}
          </p>
          {!searchQuery && onOpenFollowPeople && (
            <button
              type="button"
              onClick={onOpenFollowPeople}
              className="mt-1 min-h-[44px] px-5 py-2 rounded-xl btn-royal-glow text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>{t.friends.discoverPeopleBtn}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl divide-y divide-zinc-200/80 dark:divide-[#242429] overflow-hidden">
          {visibleFriends.map((friend) => (
            <div
              key={friend.id}
              className="p-4 flex items-center justify-between gap-3 min-h-[72px]"
            >
              <button
                type="button"
                onClick={() => onOpenUserProfile?.(friend.name)}
                aria-label={t.userProfile.viewProfileAria(friend.name)}
                className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
              >
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-base shrink-0 ${getAvatarColor(
                    friend.name
                  )}`}
                  aria-hidden="true"
                >
                  {getInitial(friend.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold text-slate-900 dark:text-[#E4E6EB] group-hover:underline truncate">
                    {friend.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums truncate">
                    <span>{t.friends.mutualFriends(friend.mutualCount)}</span>
                    <span aria-hidden="true" className="mx-1.5">
                      ·
                    </span>
                    <span>{friend.city}</span>
                  </p>
                </div>
              </button>

              <FollowGlassButton
                isFollowing={friend.added}
                status="friends"
                onClick={() => onToggleFriend(friend.id)}
                size="md"
                ariaLabel={t.friends.addFriendAria(friend.name, friend.added)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
