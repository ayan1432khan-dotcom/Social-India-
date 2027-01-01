import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Film, Pause, Play, RefreshCw, Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { MediaVisualEdits } from '../types';
import { usePersistentMedia } from '../utils/mediaPersistence';
import { getMusicTrackAudioUrl } from './editor/VideoEditorTools';

interface FeedVideoPlayerProps {
  src: string;
  localMediaId?: string;
  posterUrl?: string;
  mediaEdits?: MediaVisualEdits;
  className?: string;
  showNativeControls?: boolean;
  fillParent?: boolean;
  onSingleTap?: () => void;
  onDoubleTap?: () => void;
}

function FeedVideoPlayerImpl({
  src,
  localMediaId,
  posterUrl,
  mediaEdits,
  className = '',
  showNativeControls = false,
  fillParent = false,
  onSingleTap,
  onDoubleTap,
}: FeedVideoPlayerProps) {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const { resolvedSrc, posterSrc, isResolving } = usePersistentMedia(
    src,
    localMediaId,
    posterUrl
  );

  const [isMuted, setIsMuted] = useState(true);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showCenterControl, setShowCenterControl] = useState(true);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [useFallbackNetworkSrc, setUseFallbackNetworkSrc] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);
  const [naturalAspect, setNaturalAspect] = useState<number | null>(null);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);

  useEffect(() => {
    const handleGlobalPause = () => {
      isPausedByUserRef.current = true;
      setIsPausedByUser(true);
      setIsPlaying(false);
      videoRef.current?.pause();
      blurVideoRef.current?.pause();
      musicAudioRef.current?.pause();
    };
    window.addEventListener('socialindia:pause-all-media', handleGlobalPause);
    return () => window.removeEventListener('socialindia:pause-all-media', handleGlobalPause);
  }, []);

  const isMutedRef = useRef(true);
  const isPausedByUserRef = useRef(false);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const blurVideoRef = useRef<HTMLVideoElement | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const centerControlTimerRef = useRef<number | null>(null);
  const lastTapAtRef = useRef<number>(0);

  const clearCenterControlTimer = () => {
    if (centerControlTimerRef.current !== null) {
      window.clearTimeout(centerControlTimerRef.current);
      centerControlTimerRef.current = null;
    }
  };

  const revealCenterControlBriefly = (delayMs = 1500) => {
    clearCenterControlTimer();
    setShowCenterControl(true);
    centerControlTimerRef.current = window.setTimeout(() => {
      centerControlTimerRef.current = null;
      setShowCenterControl(false);
    }, delayMs);
  };

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      clearCenterControlTimer();
    };
  }, []);

  const trimStart = mediaEdits?.trimStart ?? 0;
  const trimEnd = mediaEdits?.trimEnd ?? 0;
  const playbackRate = mediaEdits?.playbackRate ?? 1;
  const originalVolume = mediaEdits?.originalVolume ?? 100;
  const originalMuted = Boolean(mediaEdits?.originalMuted) || originalVolume === 0;
  const musicVolume = mediaEdits?.musicVolume ?? 65;
  const musicAudioSrc = useMemo(
    () => getMusicTrackAudioUrl(mediaEdits?.musicTrackId, mediaEdits?.customMusicUrl),
    [mediaEdits?.musicTrackId, mediaEdits?.customMusicUrl]
  );

  const activeSrc =
    useFallbackNetworkSrc && src && !src.startsWith('idb://')
      ? src
      : resolvedSrc;

  useEffect(() => {
    setHasLoadError(false);
    setUseFallbackNetworkSrc(false);
  }, [src, localMediaId, retrySeed]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    const video = videoRef.current;
    if (video) {
      video.defaultMuted = true;
      video.muted = isMuted || originalMuted;
      video.volume = Math.max(0, Math.min(1, originalVolume / 100));
      video.playbackRate = playbackRate;
    }
    if (blurVideoRef.current) {
      blurVideoRef.current.playbackRate = playbackRate;
    }
    const audio = musicAudioRef.current;
    if (audio) {
      audio.volume = Math.max(0, Math.min(1, musicVolume / 100));
      audio.muted = isMuted;
      if (!isMuted && isPlaying && musicAudioSrc) {
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    }
  }, [isMuted, isPlaying, originalMuted, originalVolume, playbackRate, musicVolume, musicAudioSrc]);

  useEffect(() => {
    isPausedByUserRef.current = isPausedByUser;
  }, [isPausedByUser]);

  useEffect(() => {
    const container = containerRef.current;
    const video = videoRef.current;
    if (!container || !video || !activeSrc || hasLoadError || showNativeControls) return;

    video.defaultMuted = true;
    video.muted = isMutedRef.current;

    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || !videoRef.current) return;
        const el = videoRef.current;

        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          if (!isPausedByUserRef.current) {
            if (trimStart > 0 && el.currentTime < trimStart) {
              el.currentTime = trimStart;
            }
            el.playbackRate = playbackRate;
            el.muted = isMutedRef.current || originalMuted;
            el.volume = Math.max(0, Math.min(1, originalVolume / 100));
            el.play().catch(() => {
              el.muted = true;
              setIsMuted(true);
              el.play().catch(() => {});
            });
            blurVideoRef.current?.play().catch(() => {});
            if (musicAudioRef.current && !isMutedRef.current && musicAudioSrc) {
              musicAudioRef.current.play().catch(() => {});
            }
          }
        } else {
          el.pause();
          blurVideoRef.current?.pause();
          musicAudioRef.current?.pause();
        }
      },
      { threshold: [0, 0.3, 0.6, 0.9] }
    );

    observer.observe(container);
    return () => {
      observer.disconnect();
      video.pause();
      blurVideoRef.current?.pause();
      musicAudioRef.current?.pause();
    };
  }, [activeSrc, hasLoadError, showNativeControls, trimStart, playbackRate, originalMuted, originalVolume, musicAudioSrc]);

  const handleVideoError = () => {
    // If IndexedDB URL failed for any reason and a remote/backend URL exists, try it once
    if (!useFallbackNetworkSrc && src && !src.startsWith('idb://') && src !== activeSrc) {
      setUseFallbackNetworkSrc(true);
      return;
    }
    setHasLoadError(true);
    setIsPlaying(false);
  };

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHasLoadError(false);
    setUseFallbackNetworkSrc(false);
    setRetrySeed((prev) => prev + 1);
    if (videoRef.current) {
      videoRef.current.load();
    }
  };

  const handleTogglePlay = () => {
    if (showNativeControls || hasLoadError) return;
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      isPausedByUserRef.current = false;
      setIsPausedByUser(false);
      video.playbackRate = playbackRate;
      video.muted = isMuted || originalMuted;
      video.volume = Math.max(0, Math.min(1, originalVolume / 100));
      video.play().catch(() => {
        video.muted = true;
        setIsMuted(true);
        video.play().catch(() => {});
      });
      blurVideoRef.current?.play().catch(() => {});
      if (musicAudioRef.current && !isMuted && musicAudioSrc) {
        musicAudioRef.current.play().catch(() => {});
      }
    } else {
      isPausedByUserRef.current = true;
      setIsPausedByUser(true);
      video.pause();
      blurVideoRef.current?.pause();
      musicAudioRef.current?.pause();
    }
  };

  const handleMediaClick = () => {
    if (showNativeControls || hasLoadError) return;
    const now = Date.now();
    if (now - lastTapAtRef.current < 275) {
      lastTapAtRef.current = 0;
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      onDoubleTap?.();
      return;
    }
    lastTapAtRef.current = now;
    const handleSingleTapAction = () => {
      if (onSingleTap) {
        onSingleTap();
        if (isPlaying) {
          revealCenterControlBriefly(1800);
        }
      } else {
        handleTogglePlay();
      }
    };
    if (onDoubleTap) {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null;
        handleSingleTapAction();
      }, 235);
    } else {
      handleSingleTapAction();
    }
  };

  const handleCenterPlayPauseClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    handleTogglePlay();
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted || originalMuted;
      videoRef.current.volume = Math.max(0, Math.min(1, originalVolume / 100));
      if (!nextMuted && videoRef.current.paused) {
        setIsPausedByUser(false);
        videoRef.current.play().catch(() => {});
      }
    }
    if (musicAudioRef.current && musicAudioSrc) {
      musicAudioRef.current.muted = nextMuted;
      musicAudioRef.current.volume = Math.max(0, Math.min(1, musicVolume / 100));
      if (!nextMuted) {
        musicAudioRef.current.play().catch(() => {});
      } else {
        musicAudioRef.current.pause();
      }
    }
  };

  if (isResolving) {
    return (
      <div
        className={`relative w-full ${
          fillParent ? 'h-full' : 'min-h-[240px] max-h-[420px]'
        } bg-slate-900 flex flex-col items-center justify-center overflow-hidden ${className}`}
      >
        {posterSrc && (
          <img
            src={posterSrc}
            alt={t.postCard.videoLoading}
            className="absolute inset-0 w-full h-full object-cover opacity-65 blur-[1px]"
          />
        )}
        <div className="relative z-10 px-4 py-2 rounded-xl bg-black/65 text-white text-xs font-semibold flex items-center gap-2">
          <Film className="w-4 h-4 text-[#FF9933] animate-pulse" />
          <span>{t.postCard.videoLoading}</span>
        </div>
      </div>
    );
  }

  if (hasLoadError || !activeSrc) {
    return (
      <div
        className={`relative w-full ${
          fillParent ? 'h-full' : 'min-h-[240px] max-h-[420px]'
        } bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center overflow-hidden p-6 text-center ${className}`}
      >
        {posterSrc && (
          <img
            src={posterSrc}
            alt={t.postCard.videoUnavailable}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-xs">
          <div className="w-12 h-12 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center">
            <Film className="w-5 h-5 text-[#FF9933]" />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-white drop-shadow-xs">
            {t.postCard.videoUnavailable}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.postCard.videoRetryBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  const cropRect = mediaEdits?.cropRect;
  const hasCrop = Boolean(
    cropRect &&
      (cropRect.x > 0.01 || cropRect.y > 0.01 || cropRect.w < 0.99 || cropRect.h < 0.99)
  );
  const zoom = mediaEdits?.zoom ?? 1;
  const panX = mediaEdits?.panX ?? 0;
  const panY = mediaEdits?.panY ?? 0;
  const hasTransform =
    Boolean(mediaEdits?.rotation) ||
    Boolean(mediaEdits?.flipped) ||
    Math.abs(zoom - 1) > 0.01 ||
    Math.abs(panX) > 0.5 ||
    Math.abs(panY) > 0.5;
  const videoTransform = hasTransform
    ? `translate(${panX}%, ${panY}%) rotate(${mediaEdits?.rotation ?? 0}deg) scaleX(${
        mediaEdits?.flipped ? -1 : 1
      }) scale(${zoom})`
    : undefined;

  const cropViewportStyle =
    hasCrop && cropRect
      ? {
          left: `${-(cropRect.x / Math.max(0.05, cropRect.w)) * 100}%`,
          top: `${-(cropRect.y / Math.max(0.05, cropRect.h)) * 100}%`,
          width: `${(1 / Math.max(0.05, cropRect.w)) * 100}%`,
          height: `${(1 / Math.max(0.05, cropRect.h)) * 100}%`,
        }
      : undefined;

  const containerAspectStyle =
    !fillParent && hasCrop && cropRect
      ? {
          aspectRatio: String(
            Math.max(
              0.35,
              Math.min(2.5, (naturalAspect ?? 16 / 9) * (cropRect.w / Math.max(0.05, cropRect.h)))
            )
          ),
        }
      : undefined;

  const videoEl = (
    <>
      {mediaEdits?.blurFill ? (
        <video
          ref={blurVideoRef}
          src={activeSrc}
          muted
          loop
          playsInline
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-70"
        />
      ) : fillParent ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-slate-950"
        >
          {posterSrc && (
            <img
              src={posterSrc}
              alt=""
              className="w-full h-full object-cover scale-110 blur-2xl opacity-45"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/35 to-black/45" />
        </div>
      ) : null}

      <video
        key={`${activeSrc}-${retrySeed}`}
        ref={videoRef}
        src={activeSrc}
        poster={posterSrc}
        controls={showNativeControls}
        muted={showNativeControls ? originalMuted : isMuted || originalMuted}
        playsInline
        loop={!showNativeControls}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoWidth && v.videoHeight) {
            setNaturalAspect(v.videoWidth / v.videoHeight);
          }
          v.playbackRate = playbackRate;
          v.volume = Math.max(0, Math.min(1, originalVolume / 100));
          if (trimStart > 0 && v.currentTime < trimStart) {
            v.currentTime = trimStart;
          }
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (trimStart > 0 && v.currentTime < trimStart - 0.08) {
            v.currentTime = trimStart;
          } else if (trimEnd > trimStart && v.currentTime >= trimEnd - 0.05) {
            v.currentTime = trimStart;
            if (blurVideoRef.current) {
              blurVideoRef.current.currentTime = trimStart;
            }
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          revealCenterControlBriefly(1100);
          if (musicAudioRef.current && !isMuted && musicAudioSrc) {
            musicAudioRef.current.play().catch(() => {});
          }
        }}
        onPause={() => {
          setIsPlaying(false);
          clearCenterControlTimer();
          setShowCenterControl(true);
          musicAudioRef.current?.pause();
        }}
        onError={handleVideoError}
        style={{
          filter: mediaEdits?.cssFilter,
          transform: videoTransform,
        }}
        className={`relative w-full ${
          cropViewportStyle || fillParent ? 'h-full' : 'max-h-[420px]'
        } ${
          fillParent || mediaEdits?.blurFill
            ? 'object-contain bg-transparent'
            : 'object-cover bg-slate-950'
        } block`}
      />
    </>
  );

  const formatVideoClock = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTimeSec(v.currentTime || 0);
    const onMeta = () => setDurationSec(Number.isFinite(v.duration) ? v.duration : 0);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('loadedmetadata', onMeta);
    v.addEventListener('durationchange', onMeta);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('loadedmetadata', onMeta);
      v.removeEventListener('durationchange', onMeta);
    };
  }, [activeSrc]);

  return (
    <div
      ref={containerRef}
      onClick={handleMediaClick}
      style={containerAspectStyle}
      className={`relative w-full ${
        fillParent ? 'h-full' : 'max-h-[420px]'
      } bg-slate-950 cursor-pointer select-none touch-manipulation overflow-hidden ${className}`}
    >
      {cropViewportStyle ? (
        <div style={cropViewportStyle} className="absolute overflow-hidden">
          {videoEl}
        </div>
      ) : (
        videoEl
      )}

      {musicAudioSrc && (
        <audio ref={musicAudioRef} src={musicAudioSrc} loop preload="auto" />
      )}

      {mediaEdits?.vignette ? (
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(0,0,0,${
              (mediaEdits.vignette / 100) * 0.85
            }) 100%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />
      ) : null}

      {mediaEdits?.overlayDataUrl && (
        <img
          src={mediaEdits.overlayDataUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-contain"
        />
      )}

      {!showNativeControls && (
        <div
          className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-all duration-200 ${
            !isPlaying || showCenterControl ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
          }`}
        >
          <button
            type="button"
            onClick={handleCenterPlayPauseClick}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            tabIndex={!isPlaying || showCenterControl ? 0 : -1}
            className={`w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 text-white border border-white/25 backdrop-blur-sm shadow-lg flex items-center justify-center transition-colors cursor-pointer ${
              !isPlaying || showCenterControl ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-white" />
            ) : (
              <Play className="w-5 h-5 fill-white ml-0.5" />
            )}
          </button>
        </div>
      )}

      {!showNativeControls && showCenterControl && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 inset-x-0 z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-5 pb-2.5 px-3 flex items-center gap-2.5"
        >
          <span className="text-[11px] font-mono font-semibold text-white/95 tabular-nums shrink-0">
            {formatVideoClock(currentTimeSec)}
          </span>
          <input
            type="range"
            min={0}
            max={durationSec > 0 ? durationSec : 100}
            step={0.05}
            value={durationSec > 0 ? Math.min(currentTimeSec, durationSec) : 0}
            aria-label="Seek video"
            onChange={(e) => {
              const nextTime = Number(e.target.value);
              setCurrentTimeSec(nextTime);
              if (videoRef.current && Number.isFinite(nextTime)) {
                videoRef.current.currentTime = nextTime;
              }
              if (blurVideoRef.current && Number.isFinite(nextTime)) {
                blurVideoRef.current.currentTime = nextTime;
              }
            }}
            className="flex-1 h-1.5 bg-white/30 rounded-full appearance-none cursor-pointer accent-[#FF4D6D]"
          />
          <span className="text-[11px] font-mono font-semibold text-white/85 tabular-nums shrink-0">
            {formatVideoClock(durationSec)}
          </span>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? t.postCard.unmuteVideoAria : t.postCard.muteVideoAria}
            aria-pressed={!isMuted}
            className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/20 flex items-center justify-center shadow-md backdrop-blur-xs transition-colors cursor-pointer shrink-0"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export const FeedVideoPlayer = memo(FeedVideoPlayerImpl);
