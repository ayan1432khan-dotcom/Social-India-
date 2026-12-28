import {
  Bell,
  Cake,
  Camera,
  Check,
  CheckCheck,
  ChevronRight,
  Heart,
  MessageCircle,
  Send,
  User,
  UserCheck,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  FriendRequestItem,
  NotificationCategoryType,
  NotificationItem,
} from '../types';
import { UserAvatar } from './UserAvatar';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  friendRequests?: FriendRequestItem[];
  onMarkAllRead: () => void;
  onNotificationClick: (notif: NotificationItem) => void;
  onSendBirthdayWish?: (notif: NotificationItem) => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onOpenUserProfile?: (userName: string) => void;
}

// === START: NOTIFICATION ROUTING ===
function renderCategoryBadge(
  type: NotificationCategoryType = 'system',
  reactionEmoji?: string
) {
  switch (type) {
    case 'like':
      return (
        <span className="w-5 h-5 rounded-full bg-rose-500 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <Heart className="w-2.5 h-2.5 fill-white" />
        </span>
      );
    case 'post':
      return (
        <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white border-2 border-white dark:border-[#11113] flex items-center justify-center shadow-xs">
          <Heart className="w-2.5 h-2.5 fill-white" />
        </span>
      );
    case 'comment':
      return (
        <span className="w-5 h-5 rounded-full bg-emerald-500 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <MessageCircle className="w-2.5 h-2.5 fill-white" />
        </span>
      );
    case 'reaction':
      return (
        <span className="w-5 h-5 rounded-full bg-rose-50 dark:bg-rose-950/90 border border-rose-200 dark:border-rose-700/60 flex items-center justify-center text-[11px] leading-none shadow-xs">
          {reactionEmoji || <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500" />}
        </span>
      );
    case 'reel':
      return (
        <span className="w-5 h-5 rounded-full bg-violet-600 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <Video className="w-2.5 h-2.5" />
        </span>
      );
    case 'story':
      return (
        <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#FF9933] to-pink-500 text-white border-2 border-white dark:border-[#11113] flex items-center justify-center shadow-xs">
          <Camera className="w-2.5 h-2.5" />
        </span>
      );
    case 'follow':
    case 'follower':
      return (
        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <User className="w-2.5 h-2.5" />
        </span>
      );
    case 'friend_request':
      return (
        <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <UserPlus className="w-2.5 h-2.5" />
        </span>
      );
    case 'friend_accept':
      return (
        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <UserCheck className="w-2.5 h-2.5" />
        </span>
      );
    case 'friend_decline':
      return (
        <span className="w-5 h-5 rounded-full bg-slate-500 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <User className="w-2.5 h-2.5" />
        </span>
      );
    case 'birthday':
      return (
        <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#FF9933] to-pink-500 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <Cake className="w-2.5 h-2.5" />
        </span>
      );
    default:
      return (
        <span className="w-5 h-5 rounded-full bg-slate-600 text-white border-2 border-white dark:border-[#111113] flex items-center justify-center shadow-xs">
          <Bell className="w-2.5 h-2.5" />
        </span>
      );
  }
}
// === END: NOTIFICATION ROUTING ===

export function NotificationsView({
  notifications,
  friendRequests = [],
  onMarkAllRead,
  onNotificationClick,
  onSendBirthdayWish,
  onAcceptFriendRequest,
  onDeclineFriendRequest,
}: NotificationsViewProps) {
  const { t } = useLanguage();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <section aria-label={t.notifications.sectionLabel} className="space-y-3">
      <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[#E4E6EB]">
            {t.notifications.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#B0B3B8] mt-0.5 tabular-nums">
            <span>{t.notifications.totalCount(notifications.length)}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span>{t.notifications.unreadCount(unreadCount)}</span>
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-800 dark:text-[#E4E6EB] text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-4 h-4 text-[#1877F2] dark:text-[#60A5FA] shrink-0" />
            <span>{t.notifications.markAllRead}</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl p-8 text-center">
          <Bell className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600 dark:text-[#B0B3B8]">
            {t.notifications.empty}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111113] border border-zinc-300 dark:border-[#303038] shadow-sm rounded-2xl divide-y divide-zinc-200/80 dark:divide-[#242429] overflow-hidden">
          {notifications.map((item) => {
            const categoryType: NotificationCategoryType = item.type ?? 'system';
            const categoryLabel =
              t.notifications.typeLabels[categoryType] ?? t.notifications.typeLabels.system;

            return (
              <div
                key={item.id}
                className={`group p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors ${
                  item.read
                    ? 'bg-white dark:bg-[#111113] hover:bg-slate-50 dark:hover:bg-[#1B1B1F]/60'
                    : 'bg-[#1877F2]/[0.04] dark:bg-[#1877F2]/12 hover:bg-[#1877F2]/[0.08] dark:hover:bg-[#1877F2]/20'
                }`}
              >
                {/* === START: NOTIFICATION ROUTING === */}
                <button
                  type="button"
                  onClick={() => onNotificationClick(item)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <div className="relative shrink-0">
                    {item.actorName ? (
                      <UserAvatar
                        name={item.actorName}
                        sizeClass="w-10 h-10"
                        textClass="text-sm"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          item.read
                            ? 'bg-slate-100 dark:bg-[#1B1B1F] text-slate-500 dark:text-[#B0B3B8]'
                            : 'bg-[#1877F2]/12 text-[#1877F2] dark:text-[#60A5FA]'
                        }`}
                        aria-hidden="true"
                      >
                        <Bell className="w-4 h-4" />
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1" aria-hidden="true">
                      {renderCategoryBadge(categoryType, item.reactionEmoji)}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-xs sm:text-sm leading-snug ${
                        item.read
                          ? 'text-slate-700 dark:text-[#B0B3B8] font-normal'
                          : 'text-slate-900 dark:text-[#E4E6EB] font-semibold'
                      }`}
                    >
                      {item.text}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-[#B0B3B8] flex-wrap">
                      <span className="font-medium text-slate-600 dark:text-[#B0B3B8]">
                        {categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.time}</span>
                      {!item.read && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1877F2] dark:text-[#60A5FA] font-semibold">
                            {t.notifications.newBadge}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <ChevronRight
                    className="w-4 h-4 text-slate-400 dark:text-[#65676B] shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
                {/* === END: NOTIFICATION ROUTING === */}

                {categoryType === 'friend_request' && item.requestId && (
                  (() => {
                    const matchedReq = friendRequests.find(
                      (r) => r.id === item.requestId
                    );
                    const reqStatus =
                      matchedReq?.status ?? item.requestActionStatus ?? 'pending';

                    if (reqStatus === 'accepted') {
                      return (
                        <span className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.notifications.acceptedLabel}</span>
                        </span>
                      );
                    }
                    if (reqStatus === 'declined') {
                      return (
                        <span className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] text-slate-500 dark:text-[#B0B3B8] text-xs font-semibold inline-flex items-center shrink-0 whitespace-nowrap">
                          {t.notifications.declinedLabel}
                        </span>
                      );
                    }

                    return (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.requestId) {
                              onAcceptFriendRequest?.(item.requestId);
                            }
                          }}
                          className="min-h-[34px] px-3 py-1.5 rounded-xl btn-royal-glow text-xs font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.notifications.acceptBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.requestId) {
                              onDeclineFriendRequest?.(item.requestId);
                            }
                          }}
                          aria-label={t.notifications.declineBtn}
                          className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1B1B1F] hover:bg-slate-200 dark:hover:bg-[#2A2A30] text-slate-700 dark:text-[#E4E6EB] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5 shrink-0" />
                          <span className="hidden sm:inline">{t.notifications.declineBtn}</span>
                        </button>
                      </div>
                    );
                  })()
                )}

                {categoryType === 'birthday' && onSendBirthdayWish && (
                  <button
                    type="button"
                    disabled={Boolean(item.wished)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSendBirthdayWish(item);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 self-center transition-all whitespace-nowrap ${
                      item.wished
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 cursor-default'
                        : 'btn-royal-glow cursor-pointer active:scale-95'
                    }`}
                  >
                    {item.wished ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.notifications.wishSentBtn}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.notifications.sendWishBtn}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
