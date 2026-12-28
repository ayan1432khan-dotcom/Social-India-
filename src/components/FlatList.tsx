import {
  CSSProperties,
  ForwardedRef,
  ReactNode,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';

export interface FlatListHandle {
  scrollToIndex: (index: number, options?: { behavior?: ScrollBehavior; block?: ScrollLogicalPosition }) => void;
  scrollToOffset: (offset: number, behavior?: ScrollBehavior) => void;
}

export interface FlatListProps<T> {
  data: readonly T[];
  renderItem: (info: { item: T; index: number }) => ReactNode;
  keyExtractor?: (item: T, index: number) => string;
  initialNumToRender?: number;
  maxToRenderPerBatch?: number;
  windowSize?: number;
  estimatedItemSize?: number;
  itemGapPx?: number;
  onEndReached?: () => void;
  onEndReachedThreshold?: number;
  ListHeaderComponent?: ReactNode;
  ListFooterComponent?: ReactNode;
  ListEmptyComponent?: ReactNode;
  className?: string;
  contentContainerClassName?: string;
  style?: CSSProperties;
  useWindowScroll?: boolean;
  extraData?: unknown;
  ariaLabel?: string;
  role?: string;
}

interface MeasuredRowProps {
  itemKey: string;
  gapPx: number;
  isLast: boolean;
  onMeasure: (key: string, height: number) => void;
  children: ReactNode;
}

function MeasuredRow({
  itemKey,
  gapPx,
  isLast,
  onMeasure,
  children,
}: MeasuredRowProps) {
  const rowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;

    const report = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) {
        onMeasure(itemKey, h);
      }
    };

    report();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      report();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [itemKey, onMeasure]);

  return (
    <div
      ref={rowRef}
      data-flatlist-item={itemKey}
      style={!isLast && gapPx > 0 ? { marginBottom: `${gapPx}px` } : undefined}
    >
      {children}
    </div>
  );
}

function FlatListInner<T>(
  {
    data,
    renderItem,
    keyExtractor,
    initialNumToRender = 10,
    maxToRenderPerBatch = 10,
    windowSize = 3,
    estimatedItemSize = 360,
    itemGapPx = 16,
    onEndReached,
    onEndReachedThreshold = 0.5,
    ListHeaderComponent,
    ListFooterComponent,
    ListEmptyComponent,
    className = '',
    contentContainerClassName = '',
    style,
    useWindowScroll = false,
    extraData: _extraData,
    ariaLabel,
    role = 'list',
  }: FlatListProps<T>,
  ref: ForwardedRef<FlatListHandle>
) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const itemsWrapperRef = useRef<HTMLDivElement | null>(null);
  const endSentinelRef = useRef<HTMLDivElement | null>(null);

  const heightsRef = useRef<Map<string, number>>(new Map());
  const [measureVersion, setMeasureVersion] = useState(0);
  const measureRafRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const lastEndReachedCountRef = useRef<number>(-1);
  const onEndReachedRef = useRef(onEndReached);

  useEffect(() => {
    onEndReachedRef.current = onEndReached;
  }, [onEndReached]);

  // Reset end-reached guard when data length grows or shrinks
  useEffect(() => {
    if (data.length !== lastEndReachedCountRef.current) {
      lastEndReachedCountRef.current = -1;
    }
  }, [data.length]);

  const itemKeys = useMemo(
    () =>
      data.map((item, index) =>
        keyExtractor ? keyExtractor(item, index) : String(index)
      ),
    [data, keyExtractor]
  );

  // Prune stale heights if items were deleted
  useEffect(() => {
    if (heightsRef.current.size <= itemKeys.length + 40) return;
    const valid = new Set(itemKeys);
    for (const k of heightsRef.current.keys()) {
      if (!valid.has(k)) {
        heightsRef.current.delete(k);
      }
    }
  }, [itemKeys]);

  const handleMeasure = useCallback((key: string, height: number) => {
    const prev = heightsRef.current.get(key);
    if (prev !== undefined && Math.abs(prev - height) < 1.5) return;
    heightsRef.current.set(key, height);
    if (measureRafRef.current === null && typeof window !== 'undefined') {
      measureRafRef.current = window.requestAnimationFrame(() => {
        measureRafRef.current = null;
        setMeasureVersion((v) => v + 1);
      });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (measureRafRef.current !== null) {
        window.cancelAnimationFrame(measureRafRef.current);
      }
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  // Build cumulative offset table for exact virtualization & spacers
  const layout = useMemo(() => {
    const count = itemKeys.length;
    const offsets = new Float64Array(count + 1);
    let acc = 0;
    for (let i = 0; i < count; i += 1) {
      offsets[i] = acc;
      const measured = heightsRef.current.get(itemKeys[i]);
      const h = measured ?? estimatedItemSize;
      const gap = i < count - 1 ? itemGapPx : 0;
      acc += h + gap;
    }
    offsets[count] = acc;
    return { offsets, totalHeight: acc };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemKeys, estimatedItemSize, itemGapPx, measureVersion]);

  const [visibleRange, setVisibleRange] = useState<{ start: number; end: number }>(() => ({
    start: 0,
    end: Math.max(0, Math.min(data.length - 1, initialNumToRender - 1)),
  }));

  const maybeTriggerEndReached = useCallback(
    (distanceToEnd: number, viewportHeight: number) => {
      if (!onEndReachedRef.current || data.length === 0) return;
      const thresholdPx = Math.max(140, viewportHeight * onEndReachedThreshold);
      if (distanceToEnd <= thresholdPx && lastEndReachedCountRef.current !== data.length) {
        lastEndReachedCountRef.current = data.length;
        onEndReachedRef.current();
      }
    },
    [data.length, onEndReachedThreshold]
  );

  const updateVisibleRange = useCallback(() => {
    const total = data.length;
    if (total === 0) {
      setVisibleRange((prev) => (prev.start === 0 && prev.end === -1 ? prev : { start: 0, end: -1 }));
      return;
    }

    const wrapper = itemsWrapperRef.current;
    if (!wrapper) return;

    // If list or ancestor is hidden (display: none), keep range intact and skip end-reached check
    if (wrapper.offsetParent === null) {
      return;
    }

    let viewportTop = 0;
    let viewportBottom = 600;
    let viewportHeight = 600;

    if (useWindowScroll) {
      const rect = wrapper.getBoundingClientRect();
      viewportHeight = window.innerHeight || 720;
      viewportTop = Math.max(0, -rect.top);
      viewportBottom = Math.max(0, viewportHeight - rect.top);
    } else {
      const scroller = scrollContainerRef.current;
      if (!scroller) return;
      viewportHeight = scroller.clientHeight || 480;
      const wrapperTopInScroller = wrapper.offsetTop;
      viewportTop = Math.max(0, scroller.scrollTop - wrapperTopInScroller);
      viewportBottom = Math.max(0, scroller.scrollTop + viewportHeight - wrapperTopInScroller);
    }

    const { offsets, totalHeight } = layout;
    const overscanPx = Math.max(
      estimatedItemSize * 1.5,
      viewportHeight * Math.max(0.5, (windowSize - 1) / 2)
    );
    const minY = Math.max(0, viewportTop - overscanPx);
    const maxY = viewportBottom + overscanPx;

    // Binary search for start index
    let lo = 0;
    let hi = total - 1;
    let startIdx = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const itemBottom = offsets[mid + 1];
      if (itemBottom >= minY) {
        startIdx = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }

    // Scan forward for end index, bounded by viewport + overscan
    let endIdx = startIdx;
    while (endIdx < total - 1 && offsets[endIdx] < maxY) {
      endIdx += 1;
    }

    // Cap batch growth sensibly if initial render at top
    if (viewportTop <= 4 && startIdx === 0) {
      const maxBatchEnd = Math.min(
        total - 1,
        Math.max(endIdx, Math.min(initialNumToRender, maxToRenderPerBatch) - 1)
      );
      endIdx = maxBatchEnd;
    }

    setVisibleRange((prev) =>
      prev.start === startIdx && prev.end === endIdx
        ? prev
        : { start: startIdx, end: endIdx }
    );

    const distanceToEnd = totalHeight - viewportBottom;
    maybeTriggerEndReached(distanceToEnd, viewportHeight);
  }, [
    data.length,
    estimatedItemSize,
    initialNumToRender,
    layout,
    maxToRenderPerBatch,
    maybeTriggerEndReached,
    useWindowScroll,
    windowSize,
  ]);

  // Recompute visible slice whenever data or measured heights change
  useEffect(() => {
    updateVisibleRange();
  }, [updateVisibleRange]);

  // Listen to scroll & resize on window or inner scroll container
  useEffect(() => {
    const scheduleUpdate = () => {
      if (scrollRafRef.current !== null) return;
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        updateVisibleRange();
      });
    };

    if (useWindowScroll) {
      window.addEventListener('scroll', scheduleUpdate, { passive: true });
      window.addEventListener('resize', scheduleUpdate, { passive: true });
      return () => {
        window.removeEventListener('scroll', scheduleUpdate);
        window.removeEventListener('resize', scheduleUpdate);
      };
    }

    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    scroller.addEventListener('scroll', scheduleUpdate, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleUpdate);
      ro.observe(scroller);
    }
    return () => {
      scroller.removeEventListener('scroll', scheduleUpdate);
      ro?.disconnect();
    };
  }, [useWindowScroll, updateVisibleRange]);

  // Extra IntersectionObserver sentinel for reliable bottom detection
  useEffect(() => {
    const sentinel = endSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined' || data.length === 0) {
      return;
    }

    const rootEl = useWindowScroll ? null : scrollContainerRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (lastEndReachedCountRef.current !== data.length) {
          lastEndReachedCountRef.current = data.length;
          onEndReachedRef.current?.();
        }
      },
      {
        root: rootEl,
        rootMargin: '220px 0px',
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [data.length, useWindowScroll]);

  useImperativeHandle(
    ref,
    () => ({
      scrollToIndex: (index, options) => {
        if (index < 0 || index >= data.length) return;
        const targetOffset = layout.offsets[index] ?? 0;
        const behavior = options?.behavior ?? 'smooth';
        if (useWindowScroll) {
          const wrapper = itemsWrapperRef.current;
          const wrapperDocTop = wrapper
            ? wrapper.getBoundingClientRect().top + window.scrollY
            : 0;
          const headerOffset = options?.block === 'center' ? Math.max(80, window.innerHeight * 0.25) : 72;
          window.scrollTo({
            top: Math.max(0, wrapperDocTop + targetOffset - headerOffset),
            behavior,
          });
        } else if (scrollContainerRef.current) {
          const wrapperTop = itemsWrapperRef.current?.offsetTop ?? 0;
          scrollContainerRef.current.scrollTo({
            top: Math.max(0, wrapperTop + targetOffset),
            behavior,
          });
        }
      },
      scrollToOffset: (offset, behavior = 'smooth') => {
        if (useWindowScroll) {
          window.scrollTo({ top: Math.max(0, offset), behavior });
        } else if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTo({ top: Math.max(0, offset), behavior });
        }
      },
    }),
    [data.length, layout.offsets, useWindowScroll]
  );

  const clampedStart = Math.max(0, Math.min(visibleRange.start, Math.max(0, data.length - 1)));
  const clampedEnd = Math.max(
    clampedStart - 1,
    Math.min(visibleRange.end, data.length - 1)
  );

  const topSpacerHeight =
    data.length > 0 && clampedStart > 0 ? layout.offsets[clampedStart] : 0;
  const bottomSpacerHeight =
    data.length > 0 && clampedEnd < data.length - 1
      ? Math.max(0, layout.totalHeight - layout.offsets[clampedEnd + 1])
      : 0;

  const visibleSlice =
    data.length > 0 && clampedEnd >= clampedStart
      ? data.slice(clampedStart, clampedEnd + 1)
      : [];

  return (
    <div
      ref={scrollContainerRef}
      style={style}
      className={className}
    >
      {ListHeaderComponent}

      {data.length === 0 ? (
        ListEmptyComponent ?? null
      ) : (
        <div
          ref={itemsWrapperRef}
          role={role}
          aria-label={ariaLabel}
          className={contentContainerClassName}
        >
          {topSpacerHeight > 0 && (
            <div aria-hidden="true" style={{ height: `${topSpacerHeight}px` }} />
          )}

          {visibleSlice.map((item, localIdx) => {
            const index = clampedStart + localIdx;
            const key = itemKeys[index];
            return (
              <MeasuredRow
                key={key}
                itemKey={key}
                gapPx={itemGapPx}
                isLast={index === data.length - 1}
                onMeasure={handleMeasure}
              >
                {renderItem({ item, index })}
              </MeasuredRow>
            );
          })}

          {bottomSpacerHeight > 0 && (
            <div aria-hidden="true" style={{ height: `${bottomSpacerHeight}px` }} />
          )}
        </div>
      )}

      <div ref={endSentinelRef} aria-hidden="true" className="h-px w-full pointer-events-none" />

      {ListFooterComponent}
    </div>
  );
}

export const FlatList = forwardRef(FlatListInner) as <T>(
  props: FlatListProps<T> & { ref?: ForwardedRef<FlatListHandle> }
) => ReactNode;
