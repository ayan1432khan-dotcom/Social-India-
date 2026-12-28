import React, { useEffect, useRef } from 'react';
import { CropRect } from '../types/editor';

interface ManualCropOverlayProps {
  crop: CropRect;
  onChangeCrop: (next: CropRect) => void;
}

const ASPECT_RATIO_VALUES: Record<string, number> = {
  '1:1': 1,
  '4:5': 4 / 5,
  '9:16': 9 / 16,
  '16:9': 16 / 9,
};

type DragMode = 'move' | 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r';

function computeCropRect(
  mode: DragMode,
  startRect: CropRect,
  dxPx: number,
  dyPx: number,
  boxW: number,
  boxH: number
): CropRect {
  const safeW = Math.max(1, boxW);
  const safeH = Math.max(1, boxH);
  const minPx = Math.min(60, Math.max(24, safeW * 0.45), Math.max(24, safeH * 0.45));
  const clamp = (val: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, val));

  const sx = startRect.x * safeW;
  const sy = startRect.y * safeH;
  const sw = startRect.width * safeW;
  const sh = startRect.height * safeH;
  const right0 = sx + sw;
  const bottom0 = sy + sh;

  let nx = sx;
  let ny = sy;
  let nw = sw;
  let nh = sh;

  if (mode === 'move') {
    nx = clamp(sx + dxPx, 0, Math.max(0, safeW - sw));
    ny = clamp(sy + dyPx, 0, Math.max(0, safeH - sh));
  } else if (!startRect.lockedAspect || startRect.lockedAspect === 'free') {
    if (mode.includes('l')) {
      nx = clamp(sx + dxPx, 0, right0 - minPx);
      nw = right0 - nx;
    } else if (mode.includes('r')) {
      nw = clamp(sw + dxPx, minPx, safeW - sx);
    }

    if (mode.includes('t')) {
      ny = clamp(sy + dyPx, 0, bottom0 - minPx);
      nh = bottom0 - ny;
    } else if (mode.includes('b')) {
      nh = clamp(sh + dyPx, minPx, safeH - sy);
    }
  } else {
    const targetRatio = ASPECT_RATIO_VALUES[startRect.lockedAspect] || 1;
    const minW = Math.max(minPx, minPx * targetRatio);
    const minH = minW / targetRatio;

    if (mode === 't' || mode === 'b') {
      const cx0 = sx + sw / 2;
      const maxHByBounds = mode === 't' ? bottom0 : safeH - sy;
      const maxH = Math.max(minH, Math.min(maxHByBounds, safeW / targetRatio));
      nh = clamp(mode === 't' ? sh - dyPx : sh + dyPx, minH, maxH);
      nw = nh * targetRatio;
      ny = mode === 't' ? bottom0 - nh : sy;
      nx = clamp(cx0 - nw / 2, 0, Math.max(0, safeW - nw));
    } else if (mode === 'l' || mode === 'r') {
      const cy0 = sy + sh / 2;
      const maxWByBounds = mode === 'l' ? right0 : safeW - sx;
      const maxW = Math.max(minW, Math.min(maxWByBounds, safeH * targetRatio));
      nw = clamp(mode === 'l' ? sw - dxPx : sw + dxPx, minW, maxW);
      nh = nw / targetRatio;
      nx = mode === 'l' ? right0 - nw : sx;
      ny = clamp(cy0 - nh / 2, 0, Math.max(0, safeH - nh));
    } else {
      const anchorX = mode.includes('l') ? right0 : sx;
      const anchorY = mode.includes('t') ? bottom0 : sy;
      const availX = mode.includes('l') ? right0 : safeW - sx;
      const availY = mode.includes('t') ? bottom0 : safeH - sy;
      const maxW = Math.max(minW, Math.min(availX, availY * targetRatio));

      const wFromX = mode.includes('l') ? sw - dxPx : sw + dxPx;
      const hFromY = mode.includes('t') ? sh - dyPx : sh + dyPx;
      const wFromY = hFromY * targetRatio;
      const candW = Math.abs(dxPx) >= Math.abs(dyPx * targetRatio) ? wFromX : wFromY;

      nw = clamp(candW, minW, maxW);
      nh = nw / targetRatio;
      nx = mode.includes('l') ? anchorX - nw : anchorX;
      ny = mode.includes('t') ? anchorY - nh : anchorY;
    }
  }

  return {
    ...startRect,
    x: Number(clamp(nx / safeW, 0, 1).toFixed(4)),
    y: Number(clamp(ny / safeH, 0, 1).toFixed(4)),
    width: Number(clamp(nw / safeW, 0.05, 1).toFixed(4)),
    height: Number(clamp(nh / safeH, 0.05, 1).toFixed(4)),
  };
}

export function ManualCropOverlay({ crop, onChangeCrop }: ManualCropOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boxElRef = useRef<HTMLDivElement>(null);
  const topMaskRef = useRef<HTMLDivElement>(null);
  const bottomMaskRef = useRef<HTMLDivElement>(null);
  const leftMaskRef = useRef<HTMLDivElement>(null);
  const rightMaskRef = useRef<HTMLDivElement>(null);

  const liveCropRef = useRef<CropRect>(crop);
  const isDraggingRef = useRef(false);
  const dragStateRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    orig: CropRect;
    boxW: number;
    boxH: number;
  } | null>(null);

  const applyDomRect = (rect: CropRect) => {
    liveCropRef.current = rect;
    const leftPct = `${rect.x * 100}%`;
    const topPct = `${rect.y * 100}%`;
    const widthPct = `${rect.width * 100}%`;
    const heightPct = `${rect.height * 100}%`;
    const bottomTopPct = `${(rect.y + rect.height) * 100}%`;
    const rightLeftPct = `${(rect.x + rect.width) * 100}%`;

    if (boxElRef.current) {
      boxElRef.current.style.left = leftPct;
      boxElRef.current.style.top = topPct;
      boxElRef.current.style.width = widthPct;
      boxElRef.current.style.height = heightPct;
    }
    if (topMaskRef.current) {
      topMaskRef.current.style.height = topPct;
    }
    if (bottomMaskRef.current) {
      bottomMaskRef.current.style.top = bottomTopPct;
    }
    if (leftMaskRef.current) {
      leftMaskRef.current.style.top = topPct;
      leftMaskRef.current.style.width = leftPct;
      leftMaskRef.current.style.height = heightPct;
    }
    if (rightMaskRef.current) {
      rightMaskRef.current.style.top = topPct;
      rightMaskRef.current.style.left = rightLeftPct;
      rightMaskRef.current.style.height = heightPct;
    }
  };

  useEffect(() => {
    if (!isDraggingRef.current) {
      applyDomRect(crop);
    }
  }, [crop]);

  const startDrag = (mode: DragMode, e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...liveCropRef.current },
      boxW: Math.max(1, box.width),
      boxH: Math.max(1, box.height),
    };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    e.stopPropagation();
    const dxPx = e.clientX - drag.startX;
    const dyPx = e.clientY - drag.startY;
    const next = computeCropRect(drag.mode, drag.orig, dxPx, dyPx, drag.boxW, drag.boxH);
    applyDomRect(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    dragStateRef.current = null;
    isDraggingRef.current = false;
    onChangeCrop({ ...liveCropRef.current });
  };

  const leftPct = `${crop.x * 100}%`;
  const topPct = `${crop.y * 100}%`;
  const widthPct = `${crop.width * 100}%`;
  const heightPct = `${crop.height * 100}%`;

  return (
    <div
      ref={containerRef}
      onWheel={(e) => {
        e.stopPropagation();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        const nextZoom = Math.max(1, Math.min(3, Number(((liveCropRef.current.zoom || 1) + delta).toFixed(2))));
        onChangeCrop({ ...liveCropRef.current, zoom: nextZoom });
      }}
      className="absolute inset-0 z-30 select-none touch-none"
    >
      {/* 4 Dimmed Outer Crop Mask Views (rgba(0, 0, 0, 0.65)) */}
      <div
        ref={topMaskRef}
        style={{ top: 0, left: 0, right: 0, height: topPct }}
        className="absolute bg-black/65 pointer-events-none"
      />
      <div
        ref={bottomMaskRef}
        style={{ top: `${(crop.y + crop.height) * 100}%`, left: 0, right: 0, bottom: 0 }}
        className="absolute bg-black/65 pointer-events-none"
      />
      <div
        ref={leftMaskRef}
        style={{ top: topPct, left: 0, width: leftPct, height: heightPct }}
        className="absolute bg-black/65 pointer-events-none"
      />
      <div
        ref={rightMaskRef}
        style={{
          top: topPct,
          left: `${(crop.x + crop.width) * 100}%`,
          right: 0,
          height: heightPct,
        }}
        className="absolute bg-black/65 pointer-events-none"
      />

      {/* Interactive 8-Handle Crop Box with Rule of Thirds Grid */}
      <div
        ref={boxElRef}
        onPointerDown={(e) => startDrag('move', e)}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ left: leftPct, top: topPct, width: widthPct, height: heightPct }}
        className="absolute border-[1.5px] border-white cursor-move touch-none shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
      >
        {/* Rule of Thirds Grid Lines */}
        <span className="pointer-events-none absolute top-0 bottom-0 left-1/3 w-px bg-white/40" />
        <span className="pointer-events-none absolute top-0 bottom-0 left-2/3 w-px bg-white/40" />
        <span className="pointer-events-none absolute left-0 right-0 top-1/3 h-px bg-white/40" />
        <span className="pointer-events-none absolute left-0 right-0 top-2/3 h-px bg-white/40" />

        {/* 4 Corner White L-Brackets Inside Generous 36x36 Invisible Hitboxes */}
        <div
          onPointerDown={(e) => startDrag('tl', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Top left crop handle"
          className="absolute -top-3 -left-3 w-9 h-9 cursor-nwse-resize touch-none z-20"
        >
          <span className="pointer-events-none absolute top-[10px] left-[10px] w-4 h-4 border-t-[3.5px] border-l-[3.5px] border-white rounded-tl-[2px]" />
        </div>

        <div
          onPointerDown={(e) => startDrag('tr', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Top right crop handle"
          className="absolute -top-3 -right-3 w-9 h-9 cursor-nesw-resize touch-none z-20"
        >
          <span className="pointer-events-none absolute top-[10px] right-[10px] w-4 h-4 border-t-[3.5px] border-r-[3.5px] border-white rounded-tr-[2px]" />
        </div>

        <div
          onPointerDown={(e) => startDrag('bl', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Bottom left crop handle"
          className="absolute -bottom-3 -left-3 w-9 h-9 cursor-nesw-resize touch-none z-20"
        >
          <span className="pointer-events-none absolute bottom-[10px] left-[10px] w-4 h-4 border-b-[3.5px] border-l-[3.5px] border-white rounded-bl-[2px]" />
        </div>

        <div
          onPointerDown={(e) => startDrag('br', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Bottom right crop handle"
          className="absolute -bottom-3 -right-3 w-9 h-9 cursor-nwse-resize touch-none z-20"
        >
          <span className="pointer-events-none absolute bottom-[10px] right-[10px] w-4 h-4 border-b-[3.5px] border-r-[3.5px] border-white rounded-br-[2px]" />
        </div>

        {/* 4 Edge Midpoint Bar Handles Inside Generous 36x44 / 44x36 Hitboxes */}
        <div
          onPointerDown={(e) => startDrag('t', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Top edge crop handle"
          className="absolute -top-3 left-1/2 -translate-x-1/2 w-11 h-9 flex items-start justify-center cursor-ns-resize touch-none z-20"
        >
          <span className="pointer-events-none mt-[10px] w-7 h-1 rounded-full bg-white shadow" />
        </div>

        <div
          onPointerDown={(e) => startDrag('b', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Bottom edge crop handle"
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-11 h-9 flex items-end justify-center cursor-ns-resize touch-none z-20"
        >
          <span className="pointer-events-none mb-[10px] w-7 h-1 rounded-full bg-white shadow" />
        </div>

        <div
          onPointerDown={(e) => startDrag('l', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Left edge crop handle"
          className="absolute -left-3 top-1/2 -translate-y-1/2 w-9 h-11 flex items-center justify-start cursor-ew-resize touch-none z-20"
        >
          <span className="pointer-events-none ml-[10px] w-1 h-7 rounded-full bg-white shadow" />
        </div>

        <div
          onPointerDown={(e) => startDrag('r', e)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-label="Right edge crop handle"
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-9 h-11 flex items-center justify-end cursor-ew-resize touch-none z-20"
        >
          <span className="pointer-events-none mr-[10px] w-1 h-7 rounded-full bg-white shadow" />
        </div>
      </div>
    </div>
  );
}
