import { memo, useEffect, useRef, useState } from 'react';
import { getAvatarColor, getInitial } from '../data/initialData';
import {
  getCachedOptimizedImage,
  peekCachedOptimizedImage,
  releaseCachedImage,
  retainCachedImage,
} from '../utils/imageCache';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  sizeClass?: string;
  textClass?: string;
  className?: string;
}

function UserAvatarImpl({
  name,
  avatarUrl,
  sizeClass = 'w-10 h-10',
  textClass = 'text-base',
  className = '',
}: UserAvatarProps) {
  const initialHit = avatarUrl ? peekCachedOptimizedImage(avatarUrl, 'avatar') : null;
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string | null>(
    () => initialHit?.url ?? (avatarUrl && !avatarUrl.startsWith('idb://') ? avatarUrl : null)
  );
  const [imgFailed, setImgFailed] = useState(false);
  const retainedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const releasePrev = () => {
      if (retainedKeyRef.current) {
        releaseCachedImage(retainedKeyRef.current);
        retainedKeyRef.current = null;
      }
    };

    setImgFailed(false);
    if (!avatarUrl) {
      releasePrev();
      setResolvedAvatarUrl(null);
      return () => {
        active = false;
      };
    }

    const immediate = peekCachedOptimizedImage(avatarUrl, 'avatar');
    if (immediate) {
      if (retainedKeyRef.current !== immediate.cacheKey) {
        releasePrev();
        retainCachedImage(immediate.cacheKey);
        retainedKeyRef.current = immediate.cacheKey;
      }
      setResolvedAvatarUrl(immediate.url);
      return () => {
        active = false;
      };
    }

    if (!avatarUrl.startsWith('idb://')) {
      setResolvedAvatarUrl(avatarUrl);
    }

    void getCachedOptimizedImage(avatarUrl, 'avatar')
      .then(({ url, cacheKey }) => {
        if (!active) return;
        if (retainedKeyRef.current !== cacheKey) {
          releasePrev();
          retainCachedImage(cacheKey);
          retainedKeyRef.current = cacheKey;
        }
        setResolvedAvatarUrl(url);
      })
      .catch(() => {
        // Keep direct URL fallback
      });

    return () => {
      active = false;
    };
  }, [avatarUrl]);

  useEffect(() => {
    return () => {
      if (retainedKeyRef.current) {
        releaseCachedImage(retainedKeyRef.current);
        retainedKeyRef.current = null;
      }
    };
  }, []);

  if (resolvedAvatarUrl && !imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden shrink-0 bg-slate-200 dark:bg-[#1B1B1F] ${className}`}
      >
        <img
          src={resolvedAvatarUrl}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 ${textClass} ${getAvatarColor(
        name
      )} ${className}`}
      aria-hidden="true"
    >
      {getInitial(name)}
    </div>
  );
}

export const UserAvatar = memo(UserAvatarImpl);
