import { memo, useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import {
  ImageVariant,
  getCachedOptimizedImage,
  peekCachedOptimizedImage,
  releaseCachedImage,
  retainCachedImage,
} from '../utils/imageCache';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  variant?: ImageVariant;
  maxWidth?: number;
  localMediaId?: string;
  priority?: 'high' | 'normal' | 'low';
}

function ResilientImageImpl({
  src,
  alt,
  className = '',
  fallbackLabel,
  variant = 'feed',
  maxWidth,
  localMediaId,
  priority = 'normal',
}: ResilientImageProps) {
  const initialHit = src ? peekCachedOptimizedImage(src, variant, maxWidth) : null;
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => {
    if (initialHit) return initialHit.url;
    if (!src || src.startsWith('idb://')) return null;
    if (variant === 'full') return src;
    return null;
  });
  const [isLoaded, setIsLoaded] = useState<boolean>(() => Boolean(initialHit));
  const [hasError, setHasError] = useState(false);
  const retainedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    const releasePrevious = () => {
      if (retainedKeyRef.current) {
        releaseCachedImage(retainedKeyRef.current);
        retainedKeyRef.current = null;
      }
    };

    if (!src) {
      releasePrevious();
      setResolvedSrc(null);
      setIsLoaded(false);
      setHasError(false);
      return () => {
        active = false;
      };
    }

    setHasError(false);

    const immediate = peekCachedOptimizedImage(src, variant, maxWidth);
    if (immediate) {
      if (retainedKeyRef.current !== immediate.cacheKey) {
        releasePrevious();
        retainCachedImage(immediate.cacheKey);
        retainedKeyRef.current = immediate.cacheKey;
      }
      setResolvedSrc(immediate.url);
      setIsLoaded(true);
      return () => {
        active = false;
      };
    }

    if (variant === 'full' && !src.startsWith('idb://')) {
      releasePrevious();
      setResolvedSrc(src);
      return () => {
        active = false;
      };
    }

    setIsLoaded(false);
    void getCachedOptimizedImage(src, variant, maxWidth, localMediaId)
      .then(({ url, cacheKey }) => {
        if (!active) return;
        if (retainedKeyRef.current !== cacheKey) {
          releasePrevious();
          retainCachedImage(cacheKey);
          retainedKeyRef.current = cacheKey;
        }
        setResolvedSrc(url);
      })
      .catch(() => {
        if (!active) return;
        setResolvedSrc(src.startsWith('idb://') ? null : src);
      });

    return () => {
      active = false;
    };
  }, [src, variant, maxWidth, localMediaId]);

  useEffect(() => {
    return () => {
      if (retainedKeyRef.current) {
        releaseCachedImage(retainedKeyRef.current);
        retainedKeyRef.current = null;
      }
    };
  }, []);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50 dark:from-[#111113] dark:via-[#2C2D2E] dark:to-[#000000] text-slate-500 dark:text-[#B0B3B8] border border-slate-200/80 dark:border-[#242429] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-1.5 text-slate-400 dark:text-[#B0B3B8]" strokeWidth={1.75} />
        <span className="text-xs font-medium text-slate-500 dark:text-[#B0B3B8] px-3 text-center">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  if (!resolvedSrc) {
    return (
      <div
        aria-label={alt}
        className={`bg-slate-100 dark:bg-[#1B1B1F] ${className}`}
      />
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={priority === 'high' ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority === 'high' ? 'high' : 'low'}
      referrerPolicy="no-referrer"
      onLoad={() => setIsLoaded(true)}
      onError={() => {
        if (resolvedSrc !== src && !src.startsWith('idb://')) {
          setResolvedSrc(src);
        } else {
          setHasError(true);
        }
      }}
      className={`${className} ${isLoaded ? '' : 'bg-slate-100 dark:bg-[#1B1B1F]'}`}
    />
  );
}

export const ResilientImage = memo(ResilientImageImpl);
