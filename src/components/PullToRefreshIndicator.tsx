import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface PullToRefreshIndicatorHandle {
  setPullProgress: (pullPx: number, animateTransition?: boolean) => void;
  snapToRefreshing: () => void;
  hideSmoothly: () => void;
}

interface PullToRefreshIndicatorProps {
  isRefreshing: boolean;
  threshold: number;
}

const CIRCUMFERENCE = 2 * Math.PI * 10;

export const PullToRefreshIndicator = forwardRef<
  PullToRefreshIndicatorHandle,
  PullToRefreshIndicatorProps
>(function PullToRefreshIndicator({ isRefreshing, threshold }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const arcRef = useRef<SVGCircleElement | null>(null);

  const applyTransform = (
    pullPx: number,
    animate: boolean,
    refreshingState = false
  ) => {
    const container = containerRef.current;
    const badge = badgeRef.current;
    const svg = svgRef.current;
    const arc = arcRef.current;
    if (!container || !badge || !svg || !arc) return;

    const progress = Math.min(1, Math.max(0, pullPx / threshold));
    const isVisible = pullPx > 1 || refreshingState;

    const translateY = refreshingState
      ? 14
      : isVisible
      ? Math.min(48, pullPx * 0.62) - 24
      : -72;
    const scale = refreshingState ? 1 : isVisible ? 0.68 + progress * 0.36 : 0.65;
    const opacity = refreshingState ? 1 : isVisible ? Math.min(1, pullPx / 18) : 0;

    container.style.transition = animate
      ? 'transform 360ms cubic-bezier(0.22, 1.24, 0.36, 1), opacity 240ms ease'
      : 'none';
    container.style.transform = `translate3d(-50%, ${translateY}px, 0) scale(${scale})`;
    container.style.opacity = String(opacity);

    if (!refreshingState) {
      svg.style.transition = animate ? 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      svg.style.transform = `rotate(${Math.round(pullPx * 4.5)}deg)`;

      const dashOffset = CIRCUMFERENCE * (1 - (0.22 + progress * 0.6));
      arc.style.strokeDashoffset = String(dashOffset);
    } else {
      svg.style.transition = 'none';
      svg.style.transform = '';
      arc.style.strokeDashoffset = String(CIRCUMFERENCE * 0.2);
    }

    const ready = refreshingState || pullPx >= threshold;
    badge.dataset.ready = ready ? 'true' : 'false';
  };

  useImperativeHandle(
    ref,
    () => ({
      setPullProgress: (pullPx: number, animateTransition = false) => {
        applyTransform(pullPx, animateTransition, false);
      },
      snapToRefreshing: () => {
        applyTransform(threshold, true, true);
      },
      hideSmoothly: () => {
        applyTransform(0, true, false);
      },
    }),
    [threshold]
  );

  useEffect(() => {
    if (isRefreshing) {
      applyTransform(threshold, true, true);
    } else {
      applyTransform(0, true, false);
    }
  }, [isRefreshing, threshold]);

  return (
    <div
      ref={containerRef}
      aria-hidden={!isRefreshing}
      aria-live={isRefreshing ? 'polite' : undefined}
      role={isRefreshing ? 'status' : undefined}
      className="fixed top-[66px] sm:top-[76px] left-1/2 z-40 pointer-events-none select-none"
      style={{
        transform: 'translate3d(-50%, -72px, 0) scale(0.65)',
        opacity: 0,
        willChange: 'transform, opacity',
      }}
    >
      <div
        ref={badgeRef}
        data-ready="false"
        className="relative w-11 h-11 rounded-full bg-white/95 dark:bg-[#111113]/95 border border-slate-200/90 dark:border-[#242429] shadow-[0_4px_14px_rgba(15,23,42,0.16)] data-[ready=true]:border-blue-400/75 dark:data-[ready=true]:border-blue-400/55 data-[ready=true]:shadow-[0_8px_24px_rgba(37,99,235,0.36),0_0_18px_rgba(236,72,153,0.28)] flex items-center justify-center transition-shadow duration-200"
      >
        {isRefreshing && (
          <span
            aria-hidden="true"
            className="absolute -inset-0.5 rounded-full opacity-50 blur-[3px]"
            style={{
              background:
                'conic-gradient(from 0deg, #2563eb, #06b6d4, #10b981, #f59e0b, #ec4899, #8b5cf6, #2563eb)',
            }}
          />
        )}

        <svg
          ref={svgRef}
          viewBox="0 0 28 28"
          className={`relative w-7 h-7 ${isRefreshing ? 'animate-spin' : ''}`}
          style={{
            animationDuration: isRefreshing ? '0.68s' : undefined,
            willChange: 'transform',
          }}
        >
          <defs>
            <linearGradient id="ptr-colorful-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="28%" stopColor="#06B6D4" />
              <stop offset="54%" stopColor="#10B981" />
              <stop offset="78%" stopColor="#FF9933" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>

          <circle
            cx="14"
            cy="14"
            r="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            className="text-slate-200/80 dark:text-slate-700/80"
          />

          <circle
            ref={arcRef}
            cx="14"
            cy="14"
            r="10"
            fill="none"
            stroke="url(#ptr-colorful-grad)"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * 0.78}
          />
        </svg>
      </div>
    </div>
  );
});
