import { Clock, UserCheck, UserPlus } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { FriendshipState } from '../types';

interface FollowGlassButtonProps {
  isFollowing: boolean;
  status?: FriendshipState;
  onClick: () => void;
  size?: 'xs' | 'sm' | 'md';
  ariaLabel?: string;
  showIcon?: boolean;
  followLabel?: string;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'min-h-[32px] min-w-[82px] px-4 py-1 text-[11px] gap-1.5',
  sm: 'min-h-[36px] min-w-[100px] px-5 py-1.5 text-xs gap-1.5',
  md: 'min-h-[42px] min-w-[124px] px-6 py-2 text-sm gap-2',
};

const ICON_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-3 h-3',
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
};

export function FollowGlassButton({
  isFollowing,
  status,
  onClick,
  size = 'sm',
  ariaLabel,
  showIcon = true,
  followLabel,
  className = '',
}: FollowGlassButtonProps) {
  const { t } = useLanguage();

  const resolvedState: FriendshipState =
    status ?? (isFollowing ? 'friends' : 'none');

  if (resolvedState === 'self') return null;

  const isFriends = resolvedState === 'friends';
  const isPendingOut = resolvedState === 'pending_outgoing';
  const isPendingIn = resolvedState === 'pending_incoming';

  const label = isFriends
    ? status
      ? t.userProfile.friendsAddedBtn
      : t.postCard.friendAdded
    : isPendingOut
    ? t.userProfile.requestSentBtn
    : isPendingIn
    ? t.notifications.acceptBtn
    : followLabel ?? (status ? t.userProfile.addFriendBtn : t.postCard.addFriend);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
    onClick();
  };

  const visualClass = isFriends
    ? 'liquid-glass-following'
    : isPendingOut
    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/60 shadow-xs'
    : isPendingIn
    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500 shadow-sm'
    : 'liquid-glass-follow';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isFriends || isPendingOut}
      aria-label={ariaLabel ?? label}
      className={`rounded-full font-extrabold inline-flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap shrink-0 select-none ${
        SIZE_CLASSES[size]
      } ${visualClass} ${className}`}
    >
      {showIcon &&
        (isFriends ? (
          <UserCheck
            className={`${ICON_CLASSES[size]} shrink-0 text-emerald-600 dark:text-emerald-400`}
          />
        ) : isPendingOut ? (
          <Clock
            className={`${ICON_CLASSES[size]} shrink-0 text-amber-600 dark:text-amber-400`}
          />
        ) : isPendingIn ? (
          <UserCheck className={`${ICON_CLASSES[size]} shrink-0 text-white`} />
        ) : (
          <UserPlus
            className={`${ICON_CLASSES[size]} shrink-0 text-indigo-600 dark:text-indigo-300`}
          />
        ))}
      <span
        className={
          isFriends || isPendingOut || isPendingIn ? '' : 'liquid-glass-follow-text'
        }
      >
        {label}
      </span>
    </button>
  );
}
