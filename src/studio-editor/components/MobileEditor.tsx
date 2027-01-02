import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  HelpCircle,
  Undo2,
  Redo2,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Scan,
  Music,
  Smile,
  Type,
  Star,
  Blend,
  Layers,
  Scissors,
  Palette,
  Sparkles,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Crop,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Plus,
  Check,
  X,
  Upload,
  ChevronRight,
  Trash2,
  Droplets,
  CheckCircle2,
  Copy,
  ImagePlus,
  Search,
  RotateCcw,
  Keyboard,
  AlignLeft,
  AlignCenter,
  AlignRight,
  MessageSquare,
  Moon,
  Disc3,
  AudioWaveform,
  FolderOpen,
  Flame,
  Headset,
  Globe,
  Loader2,
  WifiOff,
  Zap,
  TrendingUp,
  Frame,
  ZoomIn,
  ZoomOut,
  Minus,
  MoreVertical,
  Download,
  Pencil,
  Clock,
  Image as ImageIcon,
} from 'lucide-react';
import {
  EditorState,
  ToolId,
  MediaClip,
  CropRect,
  PipOverlay,
  PipBlendMode,
  BlurSegment,
  BlurShape,
  StickerCategoryId,
  StickerEffect3dId,
  StickerDrawerMode,
  GiphyMediaItem,
  MusicStoreCategoryId,
  AudioStoreMode,
  AudioTrack,
  StickerOverlay,
  TextOverlay,
  TextAlignId,
  TextAnimationId,
  EffectSegment,
  FrameSegment,
  FrameCategoryId,
  AnimatedFramePreset,
  FRAME_CATEGORIES,
  generateFramePresetsBatch,
  PhotoCategoryId,
  HdPhotoItem,
  HdPhotoFetchCursor,
  PHOTO_CATEGORIES,
  getCuratedPhotosForQuery,
  normalizePhotoUrlKey,
  fetchHdPhotosBatch,
  DEFAULT_CROP,
  ASPECT_PRESETS,
  CANVAS_BACKGROUNDS,
  CANVAS_GRADIENTS,
  CLIP_ANIMATIONS,
  MUSIC_STORE_CATEGORIES,
  MUSIC_STORE_TRACKS,
  fetchMusicTracksByMode,
  filterAndRankMusicTracks,
  generateDynamicMatchingTracks,
  formatDurationMMSS,
  getShortClipDuration,
  STICKER_BOTTOM_PACKS,
  ANIMATED_3D_EMOJIS,
  getMatchingAnimated3DEmojis,
  fetchTenorMedia,
  TEXT_BG_STYLES,
  FONT_STYLES,
  TEXT_ANIMATIONS,
  EffectId,
  EffectCategoryId,
  EFFECT_CATEGORIES,
  VISUAL_EFFECTS,
  resolveActiveEffectId,
  getEffectCssClass,
  TRANSITIONS,
  COLOR_FILTERS,
  SAMPLE_IMAGES,
  formatTime,
  formatRulerTick,
  createLayerId,
  InitialMediaInput,
  SavedStudioProject,
  createInitialEditorState,
  syncEditorStateLayers,
} from '../types/editor';
import { studioAudio } from '../utils/audioSynth';
import {
  loadStudioProjects,
  saveStudioProject,
  deleteStudioProject,
  serializeEditorStateForStorage,
  renderAndDownloadStudioExport,
  triggerBrowserFileDownload,
  loadActiveSessionSync,
  loadActiveSessionAsync,
  saveActiveSessionSync,
  saveActiveSessionAsync,
  clearActiveEditorSession,
  saveMediaBlobToDb,
  rehydrateEditorStateBlobs,
  ActiveEditorSessionSnapshot,
} from '../utils/projectExportStorage';
import { SpectrumColorPicker } from './SpectrumColorPicker';
import { ManualCropOverlay } from './ManualCropOverlay';
import { EffectOverlayLayer } from './EffectOverlayLayer';
import { FrameOverlayLayer, FrameThumbnailCard } from './FrameOverlayLayer';
import { ThemeToggle } from './ThemeToggle';

export interface ExportCompletePayload {
  caption: string;
  image: string;
  clips: MediaClip[];
  aspectId: EditorState['aspectId'];
  crop?: CropRect | null;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  effectId?: EffectId;
  effectSegments?: EffectSegment[];
  frameSegments?: FrameSegment[];
  blurSegments?: BlurSegment[];
  filterId?: EditorState['filterId'];
  stickers?: StickerOverlay[];
  texts?: TextOverlay[];
  pips?: PipOverlay[];
  totalDuration: number;
  skipEditMode: boolean;
  trackTitle: string;
}

export interface MediaEditorStudioProps {
  initialMedia?: string | InitialMediaInput | InitialMediaInput[] | null;
  onExportComplete?: (payload: ExportCompletePayload) => void;
  onClose?: () => void;
  editorState?: EditorState;
  setEditorState?: (updater: EditorState | ((prev: EditorState) => EditorState)) => void;
  onRestoreEditorState?: (next: EditorState) => void;
  onResetToNewProject?: () => void;
  undoStackCount?: number;
  redoStackCount?: number;
  onUndo?: () => void;
  onRedo?: () => void;
  skipEditMode?: boolean;
  setSkipEditMode?: React.Dispatch<React.SetStateAction<boolean>>;
  onBackHome?: () => void;
  onPublishPost?: (payload: ExportCompletePayload) => void;
  initialEditorMode?: 'post' | 'story';
  initialEditorMode?: 'post' | 'story';
}

interface OverlayTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  boxWidth?: number;
}

interface DraggableOverlayProps {
  id: string;
  x: number;
  y: number;
  scale: number;
  rotation?: number;
  boxWidth?: number;
  isTextBox?: boolean;
  showWidthHandles?: boolean;
  mixBlendMode?: React.CSSProperties['mixBlendMode'];
  isSelected: boolean;
  onSelect: (id: string) => void;
  onTapEdit?: (id: string) => void;
  onTransform: (id: string, next: OverlayTransform) => void;
  onScale: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
  children: React.ReactNode;
}

function normalizeAngleDelta(deg: number): number {
  let d = deg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

function DraggableOverlay({
  id,
  x,
  y,
  scale,
  rotation = 0,
  boxWidth,
  isTextBox = false,
  showWidthHandles,
  mixBlendMode,
  isSelected,
  onSelect,
  onTapEdit,
  onTransform,
  onScale,
  onDelete,
  children,
}: DraggableOverlayProps) {
  const hasWidthHandles = showWidthHandles ?? isTextBox;
  const elRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const tapTravelRef = useRef(0);
  const pinchBaseRef = useRef<{
    dist: number;
    angleDeg: number;
    origScale: number;
    origRot: number;
  } | null>(null);
  const cornerDragRef = useRef<{
    cx: number;
    cy: number;
    v0x: number;
    v0y: number;
    origScale: number;
    origRot: number;
  } | null>(null);
  const widthDragRef = useRef<{
    side: 'left' | 'right';
    startX: number;
    origW: number;
  } | null>(null);

  const [liveTransform, setLiveTransform] = useState<OverlayTransform | null>(null);
  const liveRef = useRef<OverlayTransform | null>(null);

  const displayX = liveTransform ? liveTransform.x : x;
  const displayY = liveTransform ? liveTransform.y : y;
  const displayScale = liveTransform ? liveTransform.scale : scale;
  const displayRot = liveTransform ? liveTransform.rotation : rotation;
  const displayBoxWidth = liveTransform?.boxWidth ?? boxWidth;

  const updateLive = (next: OverlayTransform | null) => {
    liveRef.current = next;
    setLiveTransform(next);
  };

  const clampPos = useCallback((nx: number, ny: number, targetScale: number) => {
    const parentRect = elRef.current?.parentElement?.getBoundingClientRect();
    const bw = parentRect?.width || 270;
    const bh = parentRect?.height || 480;
    const selfW = elRef.current?.offsetWidth || 84;
    const selfH = elRef.current?.offsetHeight || 40;
    const padX = Math.min(bw * 0.35, Math.max(18, selfW * targetScale * 0.35));
    const padY = Math.min(bh * 0.35, Math.max(16, selfH * targetScale * 0.35));
    const maxX = Math.max(12, bw / 2 - padX);
    const maxY = Math.max(12, bh / 2 - padY);
    return {
      x: Math.max(-maxX, Math.min(maxX, Math.round(nx))),
      y: Math.max(-maxY, Math.min(maxY, Math.round(ny))),
    };
  }, []);

  const getTwoPointerMetrics = () => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length < 2) return null;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    return {
      dist: Math.hypot(dx, dy),
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onSelect(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tapTravelRef.current = 0;

    if (pointersRef.current.size >= 2) {
      const metrics = getTwoPointerMetrics();
      if (metrics) {
        dragOriginRef.current = null;
        pinchBaseRef.current = {
          dist: Math.max(12, metrics.dist),
          angleDeg: metrics.angleDeg,
          origScale: liveRef.current ? liveRef.current.scale : scale,
          origRot: liveRef.current ? liveRef.current.rotation : rotation,
        };
      }
      return;
    }

    pinchBaseRef.current = null;
    dragOriginRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: x,
      origY: y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2 && pinchBaseRef.current) {
      const metrics = getTwoPointerMetrics();
      if (!metrics) return;
      tapTravelRef.current = 99;
      const base = pinchBaseRef.current;
      const nextScale = Math.max(
        0.4,
        Math.min(3.0, Number((base.origScale * (metrics.dist / base.dist)).toFixed(3)))
      );
      const nextRot = Math.round(base.origRot + normalizeAngleDelta(metrics.angleDeg - base.angleDeg));
      updateLive({
        x: liveRef.current ? liveRef.current.x : x,
        y: liveRef.current ? liveRef.current.y : y,
        scale: nextScale,
        rotation: nextRot,
        boxWidth,
      });
      return;
    }

    if (dragOriginRef.current) {
      const dx = e.clientX - dragOriginRef.current.startX;
      const dy = e.clientY - dragOriginRef.current.startY;
      tapTravelRef.current = Math.max(tapTravelRef.current, Math.hypot(dx, dy));
      if (tapTravelRef.current < 3) return;
      const clamped = clampPos(dragOriginRef.current.origX + dx, dragOriginRef.current.origY + dy, scale);
      updateLive({
        x: clamped.x,
        y: clamped.y,
        scale,
        rotation,
        boxWidth,
      });
    }
  };

  const finishBodyPointers = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchBaseRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      const finalLive = liveRef.current;
      const travel = tapTravelRef.current;
      dragOriginRef.current = null;
      updateLive(null);
      if (
        finalLive &&
        (finalLive.x !== x ||
          finalLive.y !== y ||
          Math.abs(finalLive.scale - scale) > 0.005 ||
          finalLive.rotation !== rotation)
      ) {
        onTransform(id, finalLive);
      } else if (travel < 5 && isTextBox && onTapEdit) {
        onTapEdit(id);
      }
    }
  };

  const handleCornerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onSelect(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = elRef.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : e.clientX - 24;
    const cy = rect ? rect.top + rect.height / 2 : e.clientY - 16;
    cornerDragRef.current = {
      cx,
      cy,
      v0x: e.clientX - cx,
      v0y: e.clientY - cy,
      origScale: scale,
      origRot: rotation,
    };
  };

  const handleCornerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const base = cornerDragRef.current;
    if (!base) return;
    e.stopPropagation();
    const vx = e.clientX - base.cx;
    const vy = e.clientY - base.cy;
    const dist0 = Math.max(16, Math.hypot(base.v0x, base.v0y));
    const dist1 = Math.max(10, Math.hypot(vx, vy));
    const nextScale = Math.max(
      0.4,
      Math.min(3.0, Number((base.origScale * (dist1 / dist0)).toFixed(3)))
    );
    const deltaDeg = normalizeAngleDelta(
      ((Math.atan2(vy, vx) - Math.atan2(base.v0y, base.v0x)) * 180) / Math.PI
    );
    const nextRot = Math.round(base.origRot + deltaDeg);
    updateLive({
      x,
      y,
      scale: nextScale,
      rotation: nextRot,
      boxWidth,
    });
  };

  const handleCornerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cornerDragRef.current) return;
    e.stopPropagation();
    cornerDragRef.current = null;
    const finalLive = liveRef.current;
    updateLive(null);
    if (finalLive) {
      onTransform(id, finalLive);
    }
  };

  const handleSideWidthDown = (side: 'left' | 'right') => (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onSelect(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    widthDragRef.current = {
      side,
      startX: e.clientX,
      origW: boxWidth || elRef.current?.offsetWidth || (isTextBox ? 196 : 96),
    };
  };

  const handleSideWidthMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const base = widthDragRef.current;
    if (!base) return;
    e.stopPropagation();
    const parentW = elRef.current?.parentElement?.getBoundingClientRect().width || 270;
    const maxW = Math.max(140, Math.round(parentW - 18));
    const minW = isTextBox ? 72 : 44;
    const dx = e.clientX - base.startX;
    const signedDelta = base.side === 'right' ? dx * 1.4 : -dx * 1.4;
    const nextW = Math.max(minW, Math.min(maxW, Math.round(base.origW + signedDelta / Math.max(0.5, scale))));
    updateLive({
      x,
      y,
      scale,
      rotation,
      boxWidth: nextW,
    });
  };

  const handleSideWidthUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!widthDragRef.current) return;
    e.stopPropagation();
    widthDragRef.current = null;
    const finalLive = liveRef.current;
    updateLive(null);
    if (finalLive) {
      onTransform(id, finalLive);
    }
  };

  return (
    <div
      ref={elRef}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishBodyPointers}
      onPointerCancel={finishBodyPointers}
      onWheel={(e) => {
        if (!isSelected) return;
        e.stopPropagation();
        onScale(id, e.deltaY < 0 ? 0.08 : -0.08);
      }}
      style={{
        width: hasWidthHandles && displayBoxWidth ? `${displayBoxWidth}px` : undefined,
        transform: `translate3d(${displayX}px, ${displayY}px, 0) rotate(${displayRot}deg) scale(${displayScale})`,
        mixBlendMode,
      }}
      className={`absolute cursor-grab active:cursor-grabbing select-none touch-none ${
        hasWidthHandles && !isTextBox ? 'p-0' : 'p-1'
      } transition-shadow ${
        isSelected
          ? isTextBox
            ? 'border-[1.5px] border-white rounded-md z-30'
            : 'ring-1 ring-dashed ring-white rounded-lg z-30'
          : 'z-20'
      }`}
    >
      {children}
      {isSelected && (
        <>
          {/* Delete button: Top-left red × on Text boxes (InShot style), Top-right on Stickers/PIP/Blur */}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(id);
            }}
            aria-label="Remove overlay"
            className={`absolute -top-2.5 ${
              isTextBox ? '-left-2.5' : '-right-2.5'
            } w-5 h-5 rounded-full bg-[#FF3B5C] border border-white text-white flex items-center justify-center hover:bg-rose-600 shadow z-10`}
          >
            <X className="w-3 h-3" />
          </button>

          {/* Left & Right White Circular Side Width Handles (for Text box & Blur box resizing) */}
          {hasWidthHandles && (
            <>
              <div
                role="slider"
                aria-label="Adjust left box width"
                aria-valuenow={Math.round(displayBoxWidth || 96)}
                onPointerDown={handleSideWidthDown('left')}
                onPointerMove={handleSideWidthMove}
                onPointerUp={handleSideWidthUp}
                onPointerCancel={handleSideWidthUp}
                className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border border-zinc-900 cursor-ew-resize shadow z-10 before:content-[''] before:absolute before:-inset-3"
              />
              <div
                role="slider"
                aria-label="Adjust right box width"
                aria-valuenow={Math.round(displayBoxWidth || 96)}
                onPointerDown={handleSideWidthDown('right')}
                onPointerMove={handleSideWidthMove}
                onPointerUp={handleSideWidthUp}
                onPointerCancel={handleSideWidthUp}
                className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border border-zinc-900 cursor-ew-resize shadow z-10 before:content-[''] before:absolute before:-inset-3"
              />
            </>
          )}

          {/* Bottom-right White Circular Diagonal Resize & Rotate Handle */}
          <div
            role="slider"
            aria-label="Drag to resize and rotate overlay"
            aria-valuenow={Math.round(displayScale * 100)}
            onPointerDown={handleCornerDown}
            onPointerMove={handleCornerMove}
            onPointerUp={handleCornerUp}
            onPointerCancel={handleCornerUp}
            className={`absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full border flex items-center justify-center text-[11px] font-bold leading-none cursor-nwse-resize shadow z-10 before:content-[''] before:absolute before:-inset-3 ${
              isTextBox
                ? 'bg-white border-zinc-900 text-zinc-950 hover:bg-zinc-200'
                : 'bg-[#18181F] border-white text-white hover:bg-zinc-700'
            }`}
          >
            ⤡
          </div>
        </>
      )}
    </div>
  );
}

function RainbowWheelIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="rw-grad-a" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF3B5C" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
        <linearGradient id="rw-grad-b" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="50%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="9.5" fill="url(#rw-grad-a)" />
      <path d="M12,2.5 A9.5,9.5 0 0,1 21.5,12 A9.5,9.5 0 0,1 12,21.5 Z" fill="url(#rw-grad-b)" opacity="0.72" />
      <circle cx="12" cy="12" r="4.2" fill="#18181E" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}

function AnimatedWebText({ txt, isEditing }: { txt: TextOverlay; isEditing: boolean }) {
  const fontObj = FONT_STYLES.find((f) => f.id === txt.fontStyle) || FONT_STYLES[0];
  const anim: TextAnimationId = txt.textAnim || 'none';
  const rawText = txt.text || (isEditing ? 'Type text...' : '');
  const [typedCount, setTypedCount] = useState(rawText.length);

  useEffect(() => {
    if (anim !== 'typewriter') {
      setTypedCount(rawText.length);
      return;
    }
    if (!rawText) {
      setTypedCount(0);
      return;
    }
    let idx = 1;
    setTypedCount(1);
    const id = window.setInterval(() => {
      idx += 1;
      if (idx > rawText.length + 6) {
        idx = 1;
      }
      setTypedCount(Math.min(rawText.length, idx));
    }, 95);
    return () => window.clearInterval(id);
  }, [anim, rawText]);

  const shownText = anim === 'typewriter' ? rawText.slice(0, typedCount) : rawText;

  const isLabel =
    txt.bgStyle === 'label' ||
    txt.bgStyle === 'dark' ||
    txt.bgStyle === 'light' ||
    txt.bgStyle === 'accent';
  const resolvedBg =
    txt.bgStyle === 'label'
      ? txt.bgColor || 'rgba(9,9,11,0.84)'
      : txt.bgStyle === 'dark'
      ? 'rgba(9,9,11,0.82)'
      : txt.bgStyle === 'light'
      ? 'rgba(255,255,255,0.92)'
      : txt.bgStyle === 'accent'
      ? '#FF3B5C'
      : 'transparent';

  const strokeCol = txt.borderColor || '#09090B';
  const textShadowStyle =
    txt.bgStyle === 'outline'
      ? `1.5px 0 0 ${strokeCol}, -1.5px 0 0 ${strokeCol}, 0 1.5px 0 ${strokeCol}, 0 -1.5px 0 ${strokeCol}, 1px 1px 0 ${strokeCol}, -1px -1px 0 ${strokeCol}`
      : txt.bgStyle === 'shadow'
      ? '0 2px 7px rgba(0,0,0,0.92)'
      : 'none';

  const animClass =
    anim === 'fade'
      ? 'text-anim-fade'
      : anim === 'bounce'
      ? 'text-anim-bounce'
      : anim === 'glow'
      ? 'text-anim-glow'
      : '';

  return (
    <div
      style={{
        color: !txt.text && isEditing ? 'rgba(255,255,255,0.45)' : txt.color,
        backgroundColor: isLabel ? resolvedBg : 'transparent',
        border:
          isLabel && txt.borderColor && txt.borderColor !== 'transparent' && txt.borderColor !== '#09090B'
            ? `1.5px solid ${txt.borderColor}`
            : undefined,
        textAlign: (txt.align || 'center') as TextAlignId,
        textShadow: textShadowStyle,
      }}
      className={`w-full px-2 py-1 rounded-md text-base leading-snug whitespace-pre-wrap break-words ${fontObj.className} ${animClass}`}
    >
      {shownText}
    </div>
  );
}

const DEFAULT_PIXELS_PER_SECOND = 38;
const MAX_PIXELS_PER_SECOND = 90;
const RULER_TICK_STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];

const getRulerTickStep = (pps: number): number => {
  const safePps = Math.max(0.2, pps);
  for (let i = 0; i < RULER_TICK_STEPS.length; i += 1) {
    if (RULER_TICK_STEPS[i] * safePps >= 48) return RULER_TICK_STEPS[i];
  }
  return 600;
};

interface WebTimelineLayerTrackProps {
  label: string;
  bgClass: string;
  borderClass: string;
  startTime: number;
  endTime: number;
  maxDuration: number;
  minDuration?: number;
  pixelsPerSecond: number;
  snapTargets?: number[];
  isSelected: boolean;
  leftSlot: React.ReactNode;
  onSelect: () => void;
  onCommitRange: (start: number, end: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

function WebTimelineLayerTrack({
  label,
  bgClass,
  borderClass,
  startTime,
  endTime,
  maxDuration,
  minDuration = 0.2,
  pixelsPerSecond,
  snapTargets = [],
  isSelected,
  leftSlot,
  onSelect,
  onCommitRange,
  onDragStateChange,
}: WebTimelineLayerTrackProps) {
  const minSpan = Math.max(0.2, minDuration);
  const [dragRange, setDragRange] = useState<{ start: number; end: number } | null>(null);
  const [isHoldArmed, setIsHoldArmed] = useState(false);
  const bodyElRef = useRef<HTMLDivElement>(null);
  const holdTimerRef = useRef<number | null>(null);
  const ppsRef = useRef(pixelsPerSecond);
  ppsRef.current = pixelsPerSecond;
  const dragSession = useRef<{
    mode: 'left' | 'right' | 'move';
    startX: number;
    startY: number;
    originStart: number;
    originEnd: number;
    latestStart: number;
    latestEnd: number;
    moved: boolean;
    armed: boolean;
    pointerId: number;
  } | null>(null);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearHoldTimer();
    };
  }, [clearHoldTimer]);

  // Only block native touch scrolling while a 200ms press-and-hold drag is actively armed
  useEffect(() => {
    if (!isHoldArmed) return;
    const el = bodyElRef.current;
    if (!el) return;
    const preventScroll = (ev: TouchEvent) => {
      if (dragSession.current?.armed && ev.cancelable) {
        ev.preventDefault();
      }
    };
    el.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      el.removeEventListener('touchmove', preventScroll);
    };
  }, [isHoldArmed]);

  const curStart = dragRange ? dragRange.start : Math.max(0, startTime);
  const curEnd = dragRange ? dragRange.end : Math.max(curStart + minSpan, endTime);
  const leftPx = curStart * pixelsPerSecond;
  const rawWidthPx = (curEnd - curStart) * pixelsPerSecond;
  const widthPx = Math.max(10, rawWidthPx);
  const isCompact = widthPx < 68;
  const isTiny = widthPx < 34;

  const handleTrackPointerDown =
    (mode: 'left' | 'right' | 'move') => (e: React.PointerEvent<HTMLDivElement>) => {
      const s0 = Math.max(0, startTime);
      const e0 = Math.max(s0 + minSpan, endTime);
      clearHoldTimer();

      if (mode === 'left' || mode === 'right') {
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
        onSelect();
        onDragStateChange?.(true);
        dragSession.current = {
          mode,
          startX: e.clientX,
          startY: e.clientY,
          originStart: s0,
          originEnd: e0,
          latestStart: s0,
          latestEnd: e0,
          moved: false,
          armed: true,
          pointerId: e.pointerId,
        };
        setDragRange({ start: s0, end: e0 });
        return;
      }

      // Middle bar: allow immediate mouse move after 4px, or require 200ms press-and-hold on touch
      // so normal horizontal finger swipes scroll the entire timeline smoothly at 60fps.
      const isMouse = e.pointerType === 'mouse';
      dragSession.current = {
        mode: 'move',
        startX: e.clientX,
        startY: e.clientY,
        originStart: s0,
        originEnd: e0,
        latestStart: s0,
        latestEnd: e0,
        moved: false,
        armed: isMouse,
        pointerId: e.pointerId,
      };

      if (!isMouse) {
        const targetEl = e.currentTarget;
        const pid = e.pointerId;
        holdTimerRef.current = window.setTimeout(() => {
          holdTimerRef.current = null;
          const sess = dragSession.current;
          if (!sess || sess.pointerId !== pid) return;
          sess.armed = true;
          setIsHoldArmed(true);
          onSelect();
          onDragStateChange?.(true);
          try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate(15);
            }
          } catch {}
          try {
            targetEl.setPointerCapture(pid);
          } catch {}
        }, 200);
      }
    };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = dragSession.current;
    if (!sess) return;

    const dx = e.clientX - sess.startX;
    const dy = e.clientY - sess.startY;

    if (sess.mode === 'move' && !sess.armed) {
      // Touch moved before 200ms hold elapsed -> cancel hold so native horizontal scroll runs freely
      if (Math.hypot(dx, dy) > 6) {
        clearHoldTimer();
        dragSession.current = null;
      }
      return;
    }

    if (sess.mode === 'move' && !sess.moved && Math.abs(dx) > 4) {
      sess.moved = true;
      onSelect();
      onDragStateChange?.(true);
      try {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      } catch {}
    }

    if (sess.mode === 'move' && !sess.moved) return;
    e.stopPropagation();

    const deltaSec = dx / Math.max(0.25, ppsRef.current);
    const safeMax = Math.max(minSpan, maxDuration);
    if (sess.mode === 'left') {
      const nextStart = Number(
        Math.max(0, Math.min(sess.originEnd - minSpan, sess.originStart + deltaSec)).toFixed(1)
      );
      sess.latestStart = nextStart;
      setDragRange({ start: nextStart, end: sess.originEnd });
    } else if (sess.mode === 'right') {
      const nextEnd = Number(
        Math.min(safeMax, Math.max(sess.originStart + minSpan, sess.originEnd + deltaSec)).toFixed(1)
      );
      sess.latestEnd = nextEnd;
      setDragRange({ start: sess.originStart, end: nextEnd });
    } else {
      const dur = Math.max(minSpan, sess.originEnd - sess.originStart);
      const maxStart = Math.max(0, safeMax - dur);
      let nextStart = Number(
        Math.max(0, Math.min(maxStart, sess.originStart + deltaSec)).toFixed(1)
      );
      if (snapTargets.length > 0) {
        const snapThreshold = Math.min(0.8, Math.max(0.25, 10 / Math.max(0.5, ppsRef.current)));
        let bestDist = snapThreshold;
        let snappedStart = nextStart;
        for (const targetSec of snapTargets) {
          if (!Number.isFinite(targetSec) || targetSec < 0) continue;
          const distStart = Math.abs(nextStart - targetSec);
          if (distStart < bestDist && targetSec <= maxStart) {
            bestDist = distStart;
            snappedStart = Number(targetSec.toFixed(1));
          }
          const candidateStartFromEnd = Number((targetSec - dur).toFixed(1));
          const distEnd = Math.abs(nextStart + dur - targetSec);
          if (distEnd < bestDist && candidateStartFromEnd >= 0 && candidateStartFromEnd <= maxStart) {
            bestDist = distEnd;
            snappedStart = candidateStartFromEnd;
          }
        }
        nextStart = snappedStart;
      }
      const nextEnd = Number(Math.min(safeMax, nextStart + dur).toFixed(1));
      sess.latestStart = nextStart;
      sess.latestEnd = nextEnd;
      setDragRange({ start: nextStart, end: nextEnd });
    }
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    clearHoldTimer();
    const sess = dragSession.current;
    dragSession.current = null;
    setIsHoldArmed(false);
    setDragRange(null);
    onDragStateChange?.(false);
    if (!sess) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    const { latestStart, latestEnd, moved, mode, armed } = sess;
    if (mode !== 'move') {
      e.stopPropagation();
      onCommitRange(latestStart, latestEnd);
    } else if (moved && armed) {
      e.stopPropagation();
      onCommitRange(latestStart, latestEnd);
    } else if (e.type !== 'pointercancel') {
      onSelect();
    }
  };

  return (
    <div className="relative h-[28px] mt-1">
      <div
        style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
        title={`${label} (${curEnd - curStart >= 60 ? formatTime(curEnd - curStart) : `${(curEnd - curStart).toFixed(1)}s`})`}
        className={`absolute top-0 h-[26px] rounded-full flex items-center overflow-hidden border select-none shadow-sm ${bgClass} ${
          isSelected
            ? 'ring-2 ring-white border-white shadow-[0_0_10px_rgba(255,255,255,0.75)] z-20'
            : borderClass
        } ${isHoldArmed ? 'scale-[1.02]' : ''}`}
      >
        {/* Left Duration Trim Handle (|◀) — active ONLY on selected layer so unselected bars never block swipes */}
        {isSelected && !isTiny && (
          <div
            role="slider"
            aria-label="Trim layer start time"
            aria-valuenow={Math.round(curStart * 10)}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={handleTrackPointerDown('left')}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
            className={`relative h-full bg-black/45 hover:bg-black/65 flex items-center justify-center cursor-ew-resize shrink-0 touch-none font-black text-white tracking-tighter ${
              isCompact ? 'w-3 text-[7px]' : 'w-6 text-[8px]'
            }`}
          >
            {isCompact ? '‹' : '|◀'}
          </div>
        )}

        {/* Middle Bar: quick horizontal swipe scrolls timeline; tap selects; 200ms hold slides timing */}
        <div
          ref={bodyElRef}
          role="button"
          tabIndex={0}
          aria-label={label}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onSelect();
          }}
          onPointerDown={handleTrackPointerDown('move')}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerUp}
          className={`flex-1 min-w-0 h-full flex items-center text-white text-left cursor-grab active:cursor-grabbing overflow-hidden ${
            isHoldArmed ? 'touch-none' : 'touch-pan-x touch-pan-y'
          } ${isTiny ? 'justify-center px-0.5' : 'gap-1.5 px-1.5'}`}
        >
          {widthPx >= 18 && <span className="shrink-0 flex items-center">{leftSlot}</span>}
          {widthPx >= 46 && (
            <span className="text-[10px] font-bold truncate max-w-[160px]">{label}</span>
          )}
          {!isCompact && (
            <span className="text-[9px] font-mono tabular-nums px-1.5 py-0.5 rounded-full bg-black/25 text-white/95 shrink-0">
              {curEnd - curStart >= 60 ? formatTime(curEnd - curStart) : `${(curEnd - curStart).toFixed(1)}s`}
            </span>
          )}
        </div>

        {/* Right Duration Trim Handle (▶|) — active ONLY on selected layer */}
        {isSelected && !isTiny && (
          <div
            role="slider"
            aria-label="Trim layer end time"
            aria-valuenow={Math.round(curEnd * 10)}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={handleTrackPointerDown('right')}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
            className={`relative h-full bg-black/45 hover:bg-black/65 flex items-center justify-center cursor-ew-resize shrink-0 touch-none font-black text-white tracking-tighter ${
              isCompact ? 'w-3 text-[7px]' : 'w-6 text-[8px]'
            }`}
          >
            {isCompact ? '›' : '▶|'}
          </div>
        )}
      </div>
    </div>
  );
}

interface WebTimelineClipStripProps {
  clip: MediaClip;
  isSelected: boolean;
  pixelsPerSecond: number;
  onSelect: () => void;
  onCommitTrim: (clipId: string, trimStart: number, trimEnd: number) => void;
  onPreviewTrim?: (clipId: string, trimStart: number, trimEnd: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
  thumbContent: React.ReactNode;
}

function WebTimelineClipStrip({
  clip,
  isSelected,
  pixelsPerSecond,
  onSelect,
  onCommitTrim,
  onPreviewTrim,
  onDragStateChange,
  thumbContent,
}: WebTimelineClipStripProps) {
  const [dragTrim, setDragTrim] = useState<{ start: number; end: number } | null>(null);
  const ppsRef = useRef(pixelsPerSecond);
  ppsRef.current = pixelsPerSecond;
  const sessRef = useRef<{
    edge: 'left' | 'right';
    startX: number;
    originStart: number;
    originEnd: number;
    latestStart: number;
    latestEnd: number;
  } | null>(null);

  const maxLimit =
    clip.type === 'video'
      ? Math.max(0.5, clip.maxDuration || clip.duration || 12)
      : Math.max(clip.maxDuration || 600, 600, clip.trimEnd + 120);
  const curStart = dragTrim ? dragTrim.start : clip.trimStart;
  const curEnd = dragTrim ? dragTrim.end : clip.trimEnd;
  const clipDuration = Math.max(0.5, curEnd - curStart);
  const clipWidth = Math.max(10, clipDuration * pixelsPerSecond);
  const showLeftHandle = isSelected && clipWidth >= 32;
  const showRightHandle = isSelected;
  const isCompactClip = clipWidth < 54;

  const handleEdgeDown =
    (edge: 'left' | 'right') => (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      onSelect();
      onDragStateChange?.(true);
      sessRef.current = {
        edge,
        startX: e.clientX,
        originStart: clip.trimStart,
        originEnd: clip.trimEnd,
        latestStart: clip.trimStart,
        latestEnd: clip.trimEnd,
      };
      setDragTrim({ start: clip.trimStart, end: clip.trimEnd });
      onPreviewTrim?.(clip.id, clip.trimStart, clip.trimEnd);
    };

  const handleEdgeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = sessRef.current;
    if (!sess) return;
    e.stopPropagation();
    const deltaSec = (e.clientX - sess.startX) / Math.max(0.25, ppsRef.current);
    if (sess.edge === 'left') {
      const nextStart = Number(
        Math.max(0, Math.min(sess.originEnd - 0.5, sess.originStart + deltaSec)).toFixed(1)
      );
      sess.latestStart = nextStart;
      setDragTrim({ start: nextStart, end: sess.originEnd });
      onPreviewTrim?.(clip.id, nextStart, sess.originEnd);
    } else {
      const nextEnd = Number(
        Math.min(maxLimit, Math.max(sess.originStart + 0.5, sess.originEnd + deltaSec)).toFixed(1)
      );
      sess.latestEnd = nextEnd;
      setDragTrim({ start: sess.originStart, end: nextEnd });
      onPreviewTrim?.(clip.id, sess.originStart, nextEnd);
    }
  };

  const handleEdgeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const sess = sessRef.current;
    if (!sess) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    const { latestStart, latestEnd } = sess;
    sessRef.current = null;
    setDragTrim(null);
    onDragStateChange?.(false);
    onCommitTrim(clip.id, latestStart, latestEnd);
  };

  return (
    <div
      style={{ width: `${clipWidth}px` }}
      className={`relative h-[38px] shrink-0 rounded-lg bg-zinc-900 flex items-center justify-center select-none ${
        isSelected
          ? 'overflow-visible ring-2 ring-[#EC4899] dark:ring-white dark:shadow-[0_0_10px_rgba(255,255,255,0.65)] z-20'
          : 'overflow-hidden ring-1 ring-[#737786]/25 dark:ring-white/[0.14] opacity-90 hover:opacity-100 z-0'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="w-full h-full flex items-center justify-center overflow-hidden rounded-lg cursor-pointer touch-pan-x touch-pan-y"
      >
        {thumbContent}
      </button>

      {/* Left Draggable Edge Handle (|◀) — only on the single selected clip */}
      {showLeftHandle && (
        <div
          role="slider"
          aria-label="Trim clip start"
          aria-valuenow={Math.round(curStart * 10)}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={handleEdgeDown('left')}
          onPointerMove={handleEdgeMove}
          onPointerUp={handleEdgeUp}
          onPointerCancel={handleEdgeUp}
          className={`absolute left-0 top-0 bottom-0 flex items-center justify-center cursor-ew-resize touch-none z-30 font-black text-white rounded-l-lg border-r border-white/30 bg-[#EC4899]/95 shadow-sm ${
            isCompactClip ? 'w-3 text-[7px]' : 'w-5 text-[8px]'
          }`}
        >
          {isCompactClip ? '‹' : '|◀'}
        </div>
      )}

      {/* Right Draggable Edge Handle (▶|) — ALWAYS accessible on the single selected clip even at 10% zoom */}
      {showRightHandle && (
        <div
          role="slider"
          aria-label="Trim clip end"
          aria-valuenow={Math.round(curEnd * 10)}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={handleEdgeDown('right')}
          onPointerMove={handleEdgeMove}
          onPointerUp={handleEdgeUp}
          onPointerCancel={handleEdgeUp}
          className={`absolute -right-1 top-0 bottom-0 flex items-center justify-center cursor-ew-resize touch-none z-30 font-black text-white rounded-r-lg border-l border-white/35 bg-[#EC4899] shadow-md before:content-[''] before:absolute before:-inset-y-2 before:-right-2 before:left-0 ${
            isCompactClip ? 'w-3.5 text-[7px]' : 'w-5 text-[8px]'
          }`}
        >
          {isCompactClip ? '›' : '▶|'}
        </div>
      )}

      {clipWidth >= 42 && (
        <span className="pointer-events-none absolute top-0.5 right-4 px-1.5 py-0.5 rounded-full bg-black/80 text-[9px] font-mono font-bold text-white tabular-nums leading-none z-20">
          {clipDuration >= 60 ? formatTime(clipDuration) : `:${clipDuration.toFixed(1)}`}
        </span>
      )}
    </div>
  );
}

export default function MediaEditorStudio({
  initialMedia = null,
  onExportComplete,
  onClose,
  editorState: externalEditorState,
  setEditorState: externalSetEditorState,
  onRestoreEditorState,
  onResetToNewProject,
  undoStackCount: externalUndoStackCount,
  redoStackCount: externalRedoStackCount,
  onUndo: externalOnUndo,
  onRedo: externalOnRedo,
  skipEditMode: externalSkipEditMode,
  setSkipEditMode: externalSetSkipEditMode,
  onBackHome,
  onPublishPost,
  initialEditorMode = 'post',
}: MediaEditorStudioProps) {
  const [initialSession] = useState<ActiveEditorSessionSnapshot | null>(() =>
    initialMedia ? null : loadActiveSessionSync()
  );
  const [internalEditorState, setInternalEditorStateRaw] = useState<EditorState>(() =>
    initialSession
      ? syncEditorStateLayers(initialSession.editorState)
      : createInitialEditorState(initialMedia)
  );
  const [internalUndoStack, setInternalUndoStack] = useState<EditorState[]>([]);
  const [internalRedoStack, setInternalRedoStack] = useState<EditorState[]>([]);
  const [internalSkipEditMode, setInternalSkipEditMode] = useState<boolean>(
    () => initialSession?.skipEditMode ?? false
  );

  const editorState = externalEditorState ?? internalEditorState;
  const skipEditMode = externalSkipEditMode ?? internalSkipEditMode;
  const setSkipEditMode = externalSetSkipEditMode ?? setInternalSkipEditMode;

  const isRestoringSessionRef = useRef(false);
  const hasHydratedInitialSessionRef = useRef(Boolean(initialSession));
  const hasUserEditedSinceMountRef = useRef(false);
  const lastSessionUpdatedAtRef = useRef<number>(initialSession?.updatedAt || 0);

  const setEditorState = useCallback(
    (updater: EditorState | ((prev: EditorState) => EditorState)) => {
      if (!isRestoringSessionRef.current) {
        hasUserEditedSinceMountRef.current = true;
        hasHydratedInitialSessionRef.current = true;
        lastSessionUpdatedAtRef.current = Date.now();
      }
      if (externalSetEditorState) {
        externalSetEditorState(updater);
        return;
      }
      setInternalEditorStateRaw((prev) => {
        const rawNext = typeof updater === 'function' ? updater(prev) : updater;
        const next = syncEditorStateLayers(rawNext);
        setInternalUndoStack((stack) => [...stack.slice(-24), prev]);
        setInternalRedoStack([]);
        return next;
      });
    },
    [externalSetEditorState]
  );

  const restoreEditorStateSilently = useCallback(
    (nextState: EditorState) => {
      if (onRestoreEditorState) {
        onRestoreEditorState(nextState);
        return;
      }
      setInternalEditorStateRaw(syncEditorStateLayers(nextState));
    },
    [onRestoreEditorState]
  );

  const resetEditorToStarter = useCallback(() => {
    if (onResetToNewProject) {
      onResetToNewProject();
      return;
    }
    setInternalEditorStateRaw(createInitialEditorState());
    setInternalUndoStack([]);
    setInternalRedoStack([]);
    setInternalSkipEditMode(false);
  }, [onResetToNewProject]);

  const handleInternalUndo = useCallback(() => {
    hasUserEditedSinceMountRef.current = true;
    hasHydratedInitialSessionRef.current = true;
    lastSessionUpdatedAtRef.current = Date.now();
    setInternalUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previous = stack[stack.length - 1];
      setInternalEditorStateRaw((current) => {
        setInternalRedoStack((r) => [...r, current]);
        return previous;
      });
      return stack.slice(0, -1);
    });
  }, []);

  const handleInternalRedo = useCallback(() => {
    hasUserEditedSinceMountRef.current = true;
    hasHydratedInitialSessionRef.current = true;
    lastSessionUpdatedAtRef.current = Date.now();
    setInternalRedoStack((stack) => {
      if (stack.length === 0) return stack;
      const next = stack[stack.length - 1];
      setInternalEditorStateRaw((current) => {
        setInternalUndoStack((u) => [...u, current]);
        return next;
      });
      return stack.slice(0, -1);
    });
  }, []);

  const undoStackCount = externalUndoStackCount ?? internalUndoStack.length;
  const redoStackCount = externalRedoStackCount ?? internalRedoStack.length;
  const onUndo = externalOnUndo ?? handleInternalUndo;
  const onRedo = externalOnRedo ?? handleInternalRedo;

  const [activeTool, setActiveTool] = useState<ToolId>(null);
  const [selectedClipId, setSelectedClipId] = useState<string>(
    () => initialSession?.selectedClipId || editorState.clips[0]?.id || 'clip-1'
  );
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(() =>
    initialSession ? initialSession.currentTime : 4.4
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [showTipsModal, setShowTipsModal] = useState(false);
  const [showNewProjectConfirm, setShowNewProjectConfirm] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStageLabel, setExportStageLabel] = useState('Preparing studio export...');
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloadingAgain, setIsDownloadingAgain] = useState(false);
  const [downloadToastInfo, setDownloadToastInfo] = useState<string | null>(null);
  const lockAllEditsInPlace = useCallback(() => {
    setSelectedOverlayId(null);
    setInlineTextSession(null);
    setSelectedLayer((prev) => (prev && prev.kind !== 'audio' ? null : prev));
  }, []);
  const [postCaption, setPostCaption] = useState('Chasing turquoise waters & golden dusk ✨ #SocialIndia');
  const [postPublished, setPostPublished] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedStudioProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [showProjectsPage, setShowProjectsPage] = useState(false);
  const [openProjectMenuId, setOpenProjectMenuId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    () => initialSession?.activeProjectId ?? null
  );
  const [pendingExportPayload, setPendingExportPayload] = useState<ExportCompletePayload | null>(null);
  const [lastExportResult, setLastExportResult] = useState<{
    downloadUrl: string;
    filename: string;
    thumbnailDataUrl: string;
    isVideo: boolean;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    loadStudioProjects()
      .then((list) => setSavedProjects(list))
      .catch(() => {});
  }, []);

  const latestSessionSnapshotRef = useRef<ActiveEditorSessionSnapshot>({
    id: 'current',
    editorState,
    currentTime,
    selectedClipId,
    activeProjectId,
    skipEditMode,
    updatedAt: lastSessionUpdatedAtRef.current || Date.now(),
  });
  latestSessionSnapshotRef.current = {
    id: 'current',
    editorState,
    currentTime,
    selectedClipId,
    activeProjectId,
    skipEditMode,
    updatedAt: lastSessionUpdatedAtRef.current || Date.now(),
  };

  // Continuous auto-save of editorState (immediate sync + IndexedDB) once hydrated or edited
  useEffect(() => {
    if (isRestoringSessionRef.current || !hasHydratedInitialSessionRef.current) return;
    const now = Date.now();
    lastSessionUpdatedAtRef.current = now;
    const snapshot: ActiveEditorSessionSnapshot = {
      id: 'current',
      editorState,
      currentTime: currentTimeRef.current,
      selectedClipId,
      activeProjectId,
      skipEditMode,
      updatedAt: now,
    };
    latestSessionSnapshotRef.current = snapshot;
    saveActiveSessionAsync(snapshot).catch(() => {});
  }, [editorState, selectedClipId, activeProjectId, skipEditMode]);

  // Debounced auto-save for playhead position during scrubbing/playback
  useEffect(() => {
    if (isRestoringSessionRef.current || !hasHydratedInitialSessionRef.current) return;
    const timer = window.setTimeout(() => {
      const now = Date.now();
      lastSessionUpdatedAtRef.current = now;
      const snapshot: ActiveEditorSessionSnapshot = {
        ...latestSessionSnapshotRef.current,
        currentTime,
        updatedAt: now,
      };
      latestSessionSnapshotRef.current = snapshot;
      saveActiveSessionAsync(snapshot).catch(() => {});
    }, 220);
    return () => window.clearTimeout(timer);
  }, [currentTime]);

  // Save immediately when leaving browser (switching to Phone Gallery / minimizing app) and restore/rehydrate on return
  useEffect(() => {
    let cancelled = false;
    const flushNow = () => {
      if (!hasHydratedInitialSessionRef.current && !hasUserEditedSinceMountRef.current) return;
      const snapshot: ActiveEditorSessionSnapshot = {
        ...latestSessionSnapshotRef.current,
        currentTime: currentTimeRef.current,
        updatedAt: Math.max(lastSessionUpdatedAtRef.current, Date.now()),
      };
      lastSessionUpdatedAtRef.current = snapshot.updatedAt;
      saveActiveSessionSync(snapshot);
      saveActiveSessionAsync(snapshot).catch(() => {});
    };

    const restoreAndRehydrate = async () => {
      const capturedUpdatedAt = lastSessionUpdatedAtRef.current;
      try {
        const stored = await loadActiveSessionAsync();
        if (cancelled) return;
        if (lastSessionUpdatedAtRef.current > capturedUpdatedAt) {
          hasHydratedInitialSessionRef.current = true;
          return;
        }

        const useStored =
          Boolean(stored) &&
          ((!hasUserEditedSinceMountRef.current && lastSessionUpdatedAtRef.current === 0) ||
            (stored ? stored.updatedAt > lastSessionUpdatedAtRef.current + 120 : false));

        const targetSnapshot = useStored && stored ? stored : latestSessionSnapshotRef.current;
        const rehydrated = await rehydrateEditorStateBlobs(targetSnapshot.editorState);
        if (cancelled) return;
        if (lastSessionUpdatedAtRef.current > capturedUpdatedAt) {
          hasHydratedInitialSessionRef.current = true;
          return;
        }

        if (useStored || rehydrated.changed) {
          isRestoringSessionRef.current = true;
          if (useStored && stored) {
            lastSessionUpdatedAtRef.current = stored.updatedAt;
          }
          restoreEditorStateSilently(rehydrated.state);
          if (useStored && stored) {
            setCurrentTime(stored.currentTime);
            setSelectedClipId(stored.selectedClipId);
            setActiveProjectId(stored.activeProjectId);
            setSkipEditMode(stored.skipEditMode);
          }
          window.setTimeout(() => {
            isRestoringSessionRef.current = false;
          }, 40);
        }
      } catch {
        // Keep current in-memory timeline intact on storage read error
      } finally {
        hasHydratedInitialSessionRef.current = true;
      }
    };

    restoreAndRehydrate();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      } else if (document.visibilityState === 'visible') {
        restoreAndRehydrate();
      }
    };

    const handlePageHide = () => {
      flushNow();
    };

    const handlePageShow = () => {
      restoreAndRehydrate();
    };

    const handleBlur = () => {
      flushNow();
    };

    const handleFocus = () => {
      restoreAndRehydrate();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('beforeunload', flushNow);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('beforeunload', flushNow);
    };
  }, [restoreEditorStateSilently, setSkipEditMode]);

  const [stickerSearch, setStickerSearch] = useState('');
  const [stickerCategory, setStickerCategory] = useState<StickerCategoryId>('all');
  const [stickerPage, setStickerPage] = useState(1);
  const [stickerLoadingMore, setStickerLoadingMore] = useState(false);
  const stickerGridRef = useRef<HTMLDivElement | null>(null);
  const stickerSentinelRef = useRef<HTMLDivElement | null>(null);

  const [stickerDrawerMode, setStickerDrawerMode] = useState<StickerDrawerMode>('stickers');
  const [activeStickerPackId, setActiveStickerPackId] = useState<string>('trending');
  const [stickerPackQuery, setStickerPackQuery] = useState<string>('trending');
  const [stickerSectionLabel, setStickerSectionLabel] = useState<string>('Trending & Reactions');
  const [liveStickers, setLiveStickers] = useState<GiphyMediaItem[]>([]);
  const [liveStickerHasMore, setLiveStickerHasMore] = useState(true);
  const [liveStickerLoading, setLiveStickerLoading] = useState(false);
  const [liveStickerFallback, setLiveStickerFallback] = useState(false);
  const [broken3dUrls, setBroken3dUrls] = useState<Record<string, boolean>>({});
  const liveLoadingRef = useRef(false);
  const livePosRef = useRef('');
  const [effectCategory, setEffectCategory] = useState<EffectCategoryId>('all');
  const [showCanvasSpectrum, setShowCanvasSpectrum] = useState(false);
  const [showBgSpectrum, setShowBgSpectrum] = useState(false);
  const [draftCrop, setDraftCrop] = useState<CropRect>({ ...DEFAULT_CROP });

  const [inlineTextSession, setInlineTextSession] = useState<{
    id: string;
    isNew: boolean;
    draft: TextOverlay;
  } | null>(null);
  const [inlineTextSubTab, setInlineTextSubTab] = useState<'none' | 'color' | 'font' | 'anim'>('none');
  const [inlineColorTarget, setInlineColorTarget] = useState<'fill' | 'border' | 'bg'>('fill');

  const [cutMode, setCutMode] = useState<'trim' | 'middle'>('trim');
  const [cutMidStart, setCutMidStart] = useState(1.0);
  const [cutMidEnd, setCutMidEnd] = useState(2.5);
  const [rippleDelete, setRippleDelete] = useState(true);

  const [showMusicStoreModal, setShowMusicStoreModal] = useState(false);
  const [showStickerStoreModal, setShowStickerStoreModal] = useState(false);
  const [showFrameStoreModal, setShowFrameStoreModal] = useState(false);
  const [showPhotoStoreModal, setShowPhotoStoreModal] = useState(false);
  const [photoCategory, setPhotoCategory] = useState<PhotoCategoryId>('trending');
  const [photoSearch, setPhotoSearch] = useState('');
  const [photoItems, setPhotoItems] = useState<HdPhotoItem[]>(() =>
    getCuratedPhotosForQuery('trending', '')
  );
  const [photoPage, setPhotoPage] = useState(1);
  const [photoHasMore, setPhotoHasMore] = useState(true);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoLoadingMore, setPhotoLoadingMore] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<HdPhotoItem | null>(null);
  const [isDownloadingHdPhoto, setIsDownloadingHdPhoto] = useState(false);
  const photoGridRef = useRef<HTMLDivElement>(null);
  const photoReqIdRef = useRef(0);
  const photoLoadingRef = useRef(false);
  const seenPhotoUrlsRef = useRef<Set<string>>(new Set());
  const photoCursorRef = useRef<HdPhotoFetchCursor>({
    termIdx: 0,
    ovPage: 1,
    wmOffset: 0,
    wpOffset: 0,
  });
  const [frameCategory, setFrameCategory] = useState<FrameCategoryId>('all');
  const [framePage, setFramePage] = useState(1);
  const [frameLoadingMore, setFrameLoadingMore] = useState(false);
  const [selectedAudioCategory, setSelectedAudioCategory] = useState<MusicStoreCategoryId | null>(null);
  const [audioSearch, setAudioSearch] = useState('');
  const [audioMode, setAudioMode] = useState<AudioStoreMode>('shorts');

  const [shortsList, setShortsList] = useState<AudioTrack[]>([]);
  const [shortsPage, setShortsPage] = useState(1);
  const [hasMoreShorts, setHasMoreShorts] = useState(false);
  const [isLoadingShorts, setIsLoadingShorts] = useState(false);
  const [shortsLoadingMore, setShortsLoadingMore] = useState(false);

  const [fullSongsList, setFullSongsList] = useState<AudioTrack[]>([]);
  const [fullSongsPage, setFullSongsPage] = useState(1);
  const [hasMoreFullSongs, setHasMoreFullSongs] = useState(false);
  const [isLoadingFullSongs, setIsLoadingFullSongs] = useState(false);
  const [fullSongsLoadingMore, setFullSongsLoadingMore] = useState(false);

  const [musicFetchOffline, setMusicFetchOffline] = useState(false);
  const [previewTrackId, setPreviewTrackId] = useState<string | null>(null);
  const [previewElapsedSec, setPreviewElapsedSec] = useState(0);
  const [previewDurationSec, setPreviewDurationSec] = useState(0);
  const [selectedLayer, setSelectedLayer] = useState<{
    kind: 'audio' | 'text' | 'sticker' | 'pip' | 'effect' | 'frame' | 'blur';
    id: string;
  } | null>(null);

  const mediaInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const pipInputRef = useRef<HTMLInputElement>(null);
  const customStickerInputRef = useRef<HTMLInputElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  const timelineViewportRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewTimerRef = useRef<number | null>(null);
  const previewTickRef = useRef<number | null>(null);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;
  const musicCacheRef = useRef<Record<string, { tracks: AudioTrack[]; hasMore: boolean; page: number }>>({});
  const lastBaseQueryKeyRef = useRef('');
  const shortsLoadedKeyRef = useRef('');
  const fullSongsLoadedKeyRef = useRef('');
  const isProgrammaticScroll = useRef(false);
  const replacingAudioSegIdRef = useRef<string | null>(null);

  const [timelinePps, setTimelinePps] = useState<number>(DEFAULT_PIXELS_PER_SECOND);
  const [timelineViewportWidth, setTimelineViewportWidth] = useState<number>(
    typeof window !== 'undefined' ? Math.max(320, window.innerWidth - 24) : 360
  );
  const timelinePpsRef = useRef<number>(DEFAULT_PIXELS_PER_SECOND);
  const timelinePinchRef = useRef<{ initialDist: number; initialPps: number } | null>(null);
  const [isPinchingTimeline, setIsPinchingTimeline] = useState(false);
  const [isDraggingTimelineItem, setIsDraggingTimelineItem] = useState(false);
  const isDraggingTimelineItemRef = useRef(false);
  const [liveClipTrimPreview, setLiveClipTrimPreview] = useState<{
    clipId: string;
    trimStart: number;
    trimEnd: number;
  } | null>(null);
  const handleTimelineDragStateChange = useCallback((dragging: boolean) => {
    isDraggingTimelineItemRef.current = dragging;
    setIsDraggingTimelineItem(dragging);
    if (!dragging) {
      setLiveClipTrimPreview(null);
    }
  }, []);
  const handlePreviewClipTrim = useCallback((clipId: string, trimStart: number, trimEnd: number) => {
    setLiveClipTrimPreview({ clipId, trimStart, trimEnd });
  }, []);
  const exportAbortRef = useRef<AbortController | null>(null);

  const stopPreviewAudio = useCallback(() => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (previewTickRef.current !== null) {
      window.clearInterval(previewTickRef.current);
      previewTickRef.current = null;
    }
    setPreviewElapsedSec(0);
    setPreviewDurationSec(0);
    setPreviewTrackId((prev) => {
      if (prev) studioAudio.stop();
      return null;
    });
  }, []);

  const triggerHaptic = useCallback((ms = 15) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore haptic unavailability
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 2400);
  };

  const clipTotalDuration = useMemo(() => {
    return editorState.clips.reduce((sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart), 0);
  }, [editorState?.clips]);

  const effectiveAudioSegments = useMemo(() => {
    if (Array.isArray(editorState.audioSegments)) {
      return editorState.audioSegments;
    }
    if (editorState.audioTrack) {
      return [
        {
          id: editorState.audioTrack.id || 'aud-seg-legacy',
          track: editorState.audioTrack,
          startTime: editorState.audioTrimStart ?? 0,
          endTime: Math.max(
            (editorState.audioTrimStart ?? 0) + 0.5,
            editorState.audioTrimEnd ?? Math.max(clipTotalDuration, editorState.audioTrack.duration || clipTotalDuration)
          ),
          sourceStart: 0,
        },
      ];
    }
    return [];
  }, [editorState.audioSegments, editorState.audioTrack, editorState.audioTrimStart, editorState.audioTrimEnd, clipTotalDuration]);

  const effectivePips = useMemo<PipOverlay[]>(() => {
    if (Array.isArray(editorState.pips)) {
      return editorState.pips;
    }
    return editorState.pip ? [editorState.pip] : [];
  }, [editorState.pip, editorState.pips]);

  const effectiveEffectSegments = useMemo<EffectSegment[]>(() => {
    return Array.isArray(editorState.effectSegments) ? editorState.effectSegments : [];
  }, [editorState.effectSegments]);

  const effectiveFrameSegments = useMemo<FrameSegment[]>(() => {
    return Array.isArray(editorState.frameSegments) ? editorState.frameSegments : [];
  }, [editorState.frameSegments]);

  const effectiveBlurSegments = useMemo<BlurSegment[]>(() => {
    return Array.isArray(editorState.blurSegments) ? editorState.blurSegments : [];
  }, [editorState.blurSegments]);

  const totalDuration = useMemo(() => {
    const audioMaxEnd = skipEditMode
      ? 0
      : effectiveAudioSegments.reduce((max, s) => Math.max(max, s.endTime || 0), 0);
    const effectMaxEnd = skipEditMode
      ? 0
      : effectiveEffectSegments.reduce((max, e) => Math.max(max, e.endTime || 0), 0);
    const frameMaxEnd = skipEditMode
      ? 0
      : effectiveFrameSegments.reduce((max, f) => Math.max(max, f.endTime || 0), 0);
    return Math.max(clipTotalDuration, audioMaxEnd, effectMaxEnd, frameMaxEnd);
  }, [clipTotalDuration, effectiveAudioSegments, effectiveEffectSegments, effectiveFrameSegments, skipEditMode]);

  const fitTimelinePps = useMemo(() => {
    const usableW = Math.max(200, timelineViewportWidth - 16);
    const fit = (usableW * 0.48) / Math.max(1, totalDuration);
    return Number(Math.max(0.25, Math.min(DEFAULT_PIXELS_PER_SECOND, fit)).toFixed(2));
  }, [timelineViewportWidth, totalDuration]);

  const minTimelinePps = useMemo(
    () => Number(Math.min(2, fitTimelinePps).toFixed(2)),
    [fitTimelinePps]
  );

  const effectiveTimelinePps = useMemo(
    () => Number(Math.max(minTimelinePps, Math.min(MAX_PIXELS_PER_SECOND, timelinePps)).toFixed(2)),
    [timelinePps, minTimelinePps]
  );
  timelinePpsRef.current = effectiveTimelinePps;

  const applyTimelineZoom = useCallback(
    (rawNextPps: number) => {
      const clamped = Number(
        Math.max(minTimelinePps, Math.min(MAX_PIXELS_PER_SECOND, rawNextPps)).toFixed(2)
      );
      timelinePpsRef.current = clamped;
      setTimelinePps(clamped);
      isProgrammaticScroll.current = true;
      window.requestAnimationFrame(() => {
        if (timelineScrollRef.current) {
          timelineScrollRef.current.scrollLeft = currentTimeRef.current * clamped;
        }
        window.setTimeout(() => {
          isProgrammaticScroll.current = false;
        }, 35);
      });
    },
    [minTimelinePps]
  );

  useEffect(() => {
    const el = timelineViewportRef.current;
    if (!el) return;
    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 120) setTimelineViewportWidth(w);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const displayedFramePresets = useMemo<AnimatedFramePreset[]>(() => {
    const out: AnimatedFramePreset[] = [];
    for (let p = 1; p <= framePage; p += 1) {
      out.push(...generateFramePresetsBatch(frameCategory, p, 24));
    }
    return out;
  }, [frameCategory, framePage]);

  const loadMoreFrames = useCallback(() => {
    if (frameLoadingMore) return;
    setFrameLoadingMore(true);
    window.requestAnimationFrame(() => {
      setFramePage((p) => p + 1);
      setFrameLoadingMore(false);
    });
  }, [frameLoadingMore]);

  const loadHdPhotos = useCallback(
    async (reset = false, catOverride?: PhotoCategoryId, queryOverride?: string) => {
      const targetCat = catOverride ?? photoCategory;
      const targetQ = queryOverride ?? photoSearch;
      if (!reset && (photoLoadingRef.current || !photoHasMore)) return;

      const reqId = ++photoReqIdRef.current;
      const nextPage = reset ? 1 : photoPage + 1;
      photoLoadingRef.current = true;
      if (reset) {
        seenPhotoUrlsRef.current.clear();
        photoCursorRef.current = { termIdx: 0, ovPage: 1, wmOffset: 0, wpOffset: 0 };
        setPhotoHasMore(true);
        setPhotoLoading(true);
        const instant = getCuratedPhotosForQuery(targetCat, targetQ);
        setPhotoItems(instant);
        setPhotoPage(1);
        if (photoGridRef.current) {
          photoGridRef.current.scrollTop = 0;
        }
      } else {
        setPhotoLoadingMore(true);
      }

      try {
        const res = await fetchHdPhotosBatch(
          targetCat,
          targetQ,
          nextPage,
          24,
          seenPhotoUrlsRef.current,
          photoCursorRef.current
        );
        if (reqId !== photoReqIdRef.current) return;
        photoCursorRef.current = res.nextCursor;
        setPhotoPage(nextPage);
        setPhotoHasMore(res.hasMore && (res.items.length > 0 || !reset));
        setPhotoItems((prev) => {
          const base = reset ? [] : prev;
          const seenIds = new Set(base.map((item) => item.id));
          const seenUrls = new Set(base.map((item) => normalizePhotoUrlKey(item.hdUrl)));
          const fresh = res.items.filter((item) => {
            const urlKey = normalizePhotoUrlKey(item.hdUrl);
            if (!urlKey || seenIds.has(item.id) || seenUrls.has(urlKey)) return false;
            seenIds.add(item.id);
            seenUrls.add(urlKey);
            return true;
          });
          return [...base, ...fresh];
        });
      } finally {
        if (reqId === photoReqIdRef.current) {
          photoLoadingRef.current = false;
          setPhotoLoading(false);
          setPhotoLoadingMore(false);
        }
      }
    },
    [photoCategory, photoHasMore, photoPage, photoSearch]
  );

  useEffect(() => {
    if (!showPhotoStoreModal) return;
    const delay = photoSearch.trim() ? 320 : 0;
    const t = window.setTimeout(() => {
      loadHdPhotos(true, photoCategory, photoSearch);
    }, delay);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPhotoStoreModal, photoCategory, photoSearch]);

  const handleEditHdPhoto = useCallback(
    (photo: HdPhotoItem) => {
      const clipId = `clip-hd-${Date.now()}`;
      const blobKey = `mblob_hd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newClip: MediaClip = {
        id: clipId,
        type: 'photo',
        title: photo.title.slice(0, 22) || 'HD Photo',
        src: photo.hdUrl,
        blobKey,
        duration: 5.0,
        trimStart: 0,
        trimEnd: 5.0,
        maxDuration: 600.0,
        volume: 1.0,
        muted: false,
        rotation: 0,
        flipH: false,
        flipV: false,
        crop: { ...DEFAULT_CROP },
      };

      const isUsingUntouchedDefaults =
        editorState.clips.length <= 2 &&
        editorState.clips.every((c) => c.id === 'clip-1' || c.id === 'clip-2');

      let jumpTime = 0;
      if (!isUsingUntouchedDefaults) {
        jumpTime = editorState.clips.reduce(
          (sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart),
          0
        );
      }

      setEditorState((prev) => {
        const prevIsDefaults =
          prev.clips.length <= 2 &&
          prev.clips.every((c) => c.id === 'clip-1' || c.id === 'clip-2');
        const nextClips = prevIsDefaults ? [newClip] : [...prev.clips, newClip];
        const nextTotal = Math.max(
          5.0,
          Number(
            nextClips
              .reduce((sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart), 0)
              .toFixed(1)
          )
        );
        const syncedFrames = (prev.frameSegments || []).map((fr) =>
          fr.endTime < nextTotal && prevIsDefaults ? { ...fr, endTime: nextTotal } : fr
        );
        return {
          ...prev,
          clips: nextClips,
          frameSegments: syncedFrames,
        };
      });

      setSelectedLayer(null);
      setSelectedOverlayId(null);
      setSelectedClipId(clipId);
      setCurrentTime(jumpTime);
      setPreviewPhoto(null);
      setShowPhotoStoreModal(false);
      showToast('HD Photo loaded onto editor canvas ✓');

      // Cache photo blob in IndexedDB silently so offline export & reloads stay crisp
      if (photo.hdUrl.startsWith('http')) {
        fetch(photo.hdUrl, { mode: 'cors' })
          .then((r) => (r.ok ? r.blob() : null))
          .then(async (blob) => {
            if (!blob || blob.size === 0) return;
            await saveMediaBlobToDb(blobKey, blob, `${photo.title}.jpg`);
            const objUrl = URL.createObjectURL(blob);
            setEditorState((prev) => ({
              ...prev,
              clips: prev.clips.map((c) => (c.id === clipId ? { ...c, src: objUrl } : c)),
            }));
          })
          .catch(() => {});
      }
    },
    [editorState.clips, setEditorState]
  );

  const handleDownloadHdPhoto = useCallback(async (photo: HdPhotoItem) => {
    setIsDownloadingHdPhoto(true);
    const filename = 'SocialIndia_HD_Photo.jpg';
    try {
      const resp = await fetch(photo.hdUrl, { mode: 'cors' });
      if (resp.ok) {
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerBrowserFileDownload(blobUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        showToast('HD Photo Saved to Gallery ✓');
        return;
      }
    } catch {
      // Fallback to CORS canvas re-encode below
    }

    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth || photo.width || 1080;
            c.height = img.naturalHeight || photo.height || 1080;
            const ctx = c.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            c.toBlob((b) => resolve(b), 'image/jpeg', 0.94);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = photo.hdUrl;
      });
      if (blob) {
        const blobUrl = URL.createObjectURL(blob);
        triggerBrowserFileDownload(blobUrl, filename);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        showToast('HD Photo Saved to Gallery ✓');
        return;
      }
    } catch {
      // Direct anchor download fallback
    }

    triggerBrowserFileDownload(photo.hdUrl, filename);
    showToast('HD Photo Saved to Gallery ✓');
  }, []);

  // Ensure helper closure ends cleanly before getNextZIndex
  useEffect(() => {
    if (!showPhotoStoreModal && previewPhoto) {
      setPreviewPhoto(null);
    }
  }, [showPhotoStoreModal, previewPhoto]);

  useEffect(() => {
    if (!isDownloadingHdPhoto) return;
    const t = window.setTimeout(() => setIsDownloadingHdPhoto(false), 350);
    return () => window.clearTimeout(t);
  }, [isDownloadingHdPhoto]);

  const getNextZIndex = useCallback((state: EditorState) => {
    const pipsList = Array.isArray(state.pips) ? state.pips : state.pip ? [state.pip] : [];
    const maxZ = [
      ...(state.audioSegments || []).map((s) => s.zIndex || 0),
      ...state.texts.map((t) => t.zIndex || 0),
      ...state.stickers.map((s) => s.zIndex || 0),
      ...pipsList.map((p) => p.zIndex || 0),
      ...(state.effectSegments || []).map((e) => e.zIndex || 0),
      ...(state.frameSegments || []).map((f) => f.zIndex || 0),
      ...(state.blurSegments || []).map((b) => b.zIndex || 0),
    ].reduce((m, val) => (val > m ? val : m), 0);
    return maxZ + 1;
  }, []);

  const audioSyncRef = useRef<{ wasPlaying: boolean; segId: string | null; time: number }>({
    wasPlaying: false,
    segId: null,
    time: 0,
  });

  const activeClipInfo = useMemo(() => {
    let accumulated = 0;
    for (let i = 0; i < editorState.clips.length; i++) {
      const clip = editorState.clips[i];
      const dur = Math.max(0.5, clip.trimEnd - clip.trimStart);
      if (currentTime <= accumulated + dur || i === editorState.clips.length - 1) {
        return { clip, index: i, clipStart: accumulated, clipDur: dur };
      }
      accumulated += dur;
    }
    return { clip: editorState.clips[0], index: 0, clipStart: 0, clipDur: 5 };
  }, [editorState.clips, currentTime]);

  const selectedClip = useMemo(() => {
    return editorState.clips.find((c) => c.id === selectedClipId) || editorState.clips[0];
  }, [editorState.clips, selectedClipId]);

  // Playback timer loop across full timeline (longest of video or audio)
  useEffect(() => {
    if (!isPlaying) {
      if (videoRef.current) videoRef.current.pause();
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.1;
        if (next >= totalDuration) {
          return 0;
        }
        return Number(next.toFixed(1));
      });
    }, 100);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, totalDuration]);

  // Sync HTMLVideoElement playhead & trim bounds smoothly with timeline
  useEffect(() => {
    const vEl = videoRef.current;
    const clip = activeClipInfo.clip;
    if (!vEl || !clip || clip.type !== 'video') return;
    vEl.volume = editorState.originalMuted ? 0 : Math.min(1, editorState.originalVolume / 2);

    const withinClip = currentTime <= activeClipInfo.clipStart + activeClipInfo.clipDur;
    const relOffset = Math.max(0, Math.min(activeClipInfo.clipDur, currentTime - activeClipInfo.clipStart));
    const desiredVideoTime = Math.min(clip.trimEnd, clip.trimStart + relOffset);

    if (isPlaying && withinClip) {
      if (Math.abs(vEl.currentTime - desiredVideoTime) > 0.45 && vEl.readyState >= 1) {
        try {
          vEl.currentTime = desiredVideoTime;
        } catch {
          // Ignore seek error while loading
        }
      }
      if (vEl.paused) {
        vEl.play().catch(() => {});
      }
    } else {
      if (!vEl.paused) vEl.pause();
      if (Math.abs(vEl.currentTime - desiredVideoTime) > 0.18 && vEl.readyState >= 1) {
        try {
          vEl.currentTime = desiredVideoTime;
        } catch {
          // Ignore seek error while loading
        }
      }
    }
  }, [activeClipInfo, currentTime, isPlaying, editorState.originalMuted, editorState.originalVolume]);

  // Segment-aware audio playback sync (plays each cut audio piece at its exact sourceStart offset)
  useEffect(() => {
    const activeSeg =
      isPlaying && !skipEditMode
        ? effectiveAudioSegments.find((s) => currentTime >= s.startTime && currentTime < s.endTime) || null
        : null;
    const prevSync = audioSyncRef.current;

    if (!activeSeg) {
      if (prevSync.segId !== null || prevSync.wasPlaying) {
        studioAudio.stop();
      }
      audioSyncRef.current = { wasPlaying: isPlaying, segId: null, time: currentTime };
      return;
    }

    const jumped = Math.abs(currentTime - prevSync.time) > 0.35;
    const needsStart = !prevSync.wasPlaying || prevSync.segId !== activeSeg.id || jumped;
    audioSyncRef.current = { wasPlaying: true, segId: activeSeg.id, time: currentTime };

    if (needsStart) {
      const trackDur = Math.max(1, activeSeg.track.duration || 30);
      const segOffset = (activeSeg.sourceStart || 0) + Math.max(0, currentTime - activeSeg.startTime);
      studioAudio.start(
        activeSeg.track.id,
        editorState.musicVolume,
        activeSeg.track.objectUrl || activeSeg.track.previewUrl || activeSeg.track.audioUrl || undefined,
        segOffset % trackDur,
        activeSeg.track.title
      );
    }
  }, [isPlaying, currentTime, effectiveAudioSegments, editorState.musicVolume, skipEditMode]);

  useEffect(() => {
    return () => {
      studioAudio.stop();
    };
  }, []);

  useEffect(() => {
    studioAudio.setVolume(editorState.musicVolume);
    if (videoRef.current) {
      videoRef.current.volume = editorState.originalMuted ? 0 : Math.min(1, editorState.originalVolume / 2);
    }
  }, [editorState.musicVolume, editorState.originalVolume, editorState.originalMuted]);

  useEffect(() => {
    if (isPlaying && timelineScrollRef.current) {
      isProgrammaticScroll.current = true;
      timelineScrollRef.current.scrollLeft = currentTime * effectiveTimelinePps;
      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 20);
    }
  }, [currentTime, isPlaying, effectiveTimelinePps]);

  const handleTimelineScroll = () => {
    if (
      isPlaying ||
      isProgrammaticScroll.current ||
      isPinchingTimeline ||
      isDraggingTimelineItemRef.current ||
      !timelineScrollRef.current
    )
      return;
    const x = Math.max(0, timelineScrollRef.current.scrollLeft);
    const sec = Math.min(totalDuration, Number((x / Math.max(0.25, effectiveTimelinePps)).toFixed(1)));
    setCurrentTime(sec);
  };

  const probeVideoDuration = (objectUrl: string): Promise<number | null> => {
    return new Promise((resolve) => {
      const vid = document.createElement('video');
      vid.preload = 'metadata';
      vid.muted = true;
      let settled = false;
      const finish = (dur: number | null) => {
        if (settled) return;
        settled = true;
        vid.removeAttribute('src');
        vid.load();
        resolve(dur);
      };
      const timer = window.setTimeout(() => finish(null), 5000);
      vid.addEventListener(
        'loadedmetadata',
        () => {
          window.clearTimeout(timer);
          const raw = vid.duration;
          finish(Number.isFinite(raw) && raw > 0 ? Number(raw.toFixed(1)) : null);
        },
        { once: true }
      );
      vid.addEventListener(
        'error',
        () => {
          window.clearTimeout(timer);
          finish(null);
        },
        { once: true }
      );
      vid.src = objectUrl;
    });
  };

  const handleMediaFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    const newClips: MediaClip[] = await Promise.all(
      files.map(async (file, idx) => {
        const blobKey = `mblob_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
        saveMediaBlobToDb(blobKey, file, file.name).catch(() => {});
        const url = URL.createObjectURL(file);
        const isVideo =
          file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|mkv|avi)$/i.test(file.name);
        let dur = 5.0;
        if (isVideo) {
          const probed = await Promise.race([probeVideoDuration(url), new Promise<number>((r) => setTimeout(() => r(6.0), 2000))]);
          dur = probed && probed > 0 ? Math.max(0.5, probed) : 6.0;
        }
        return {
          id: `clip-${Date.now()}-${idx}`,
          type: isVideo ? 'video' : 'photo',
          title: file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || (isVideo ? 'Video Clip' : 'Photo Clip'),
          src: url,
          blobKey,
          duration: dur,
          trimStart: 0,
          trimEnd: dur,
          maxDuration: isVideo ? dur : 600.0,
          volume: 1.0,
          muted: false,
          rotation: 0,
          flipH: false,
          flipV: false,
          crop: { ...DEFAULT_CROP },
        };
      })
    );

    setEditorState((prev) => ({
      ...prev,
      clips: [...prev.clips, ...newClips],
    }));
    setSelectedLayer(null);
    setSelectedClipId(newClips[0].id);
    const firstIsVideo = newClips[0].type === 'video';
    showToast(
      newClips.length === 1 && firstIsVideo
        ? `Added full ${formatTime(newClips[0].duration)} video to timeline`
        : `Added ${newClips.length} clip${newClips.length > 1 ? 's' : ''} to timeline`
    );
  };

  useEffect(() => {
    if (!showMusicStoreModal || isPlaying) {
      stopPreviewAudio();
    }
  }, [showMusicStoreModal, isPlaying, stopPreviewAudio]);

  useEffect(() => {
    return () => {
      if (previewTimerRef.current !== null) {
        window.clearTimeout(previewTimerRef.current);
      }
      if (previewTickRef.current !== null) {
        window.clearInterval(previewTickRef.current);
      }
      studioAudio.stop();
    };
  }, []);

  // Unified Dual-Mode Music Fetch (Shorts vs Full Song) with isolated tab states
  useEffect(() => {
    if (!showMusicStoreModal) return;
    const trimmed = audioSearch.trim();
    const catObj = selectedAudioCategory
      ? MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory) || null
      : null;

    if (!trimmed && !catObj) {
      lastBaseQueryKeyRef.current = '';
      shortsLoadedKeyRef.current = '';
      fullSongsLoadedKeyRef.current = '';
      setShortsList([]);
      setShortsPage(1);
      setHasMoreShorts(false);
      setIsLoadingShorts(false);
      setShortsLoadingMore(false);
      setFullSongsList([]);
      setFullSongsPage(1);
      setHasMoreFullSongs(false);
      setIsLoadingFullSongs(false);
      setFullSongsLoadingMore(false);
      setMusicFetchOffline(false);
      return;
    }

    const queryTerm = trimmed || catObj!.searchTerm;
    const baseQueryKey = trimmed ? `q:${trimmed.toLowerCase()}` : `cat:${catObj!.id}`;
    const cacheKey = `${audioMode}:${baseQueryKey}`;

    if (lastBaseQueryKeyRef.current !== baseQueryKey) {
      lastBaseQueryKeyRef.current = baseQueryKey;
      shortsLoadedKeyRef.current = '';
      fullSongsLoadedKeyRef.current = '';
      setShortsList([]);
      setShortsPage(1);
      setHasMoreShorts(false);
      setShortsLoadingMore(false);
      setFullSongsList([]);
      setFullSongsPage(1);
      setHasMoreFullSongs(false);
      setFullSongsLoadingMore(false);
      setMusicFetchOffline(false);
    }

    if (audioMode === 'shorts' && shortsLoadedKeyRef.current === baseQueryKey) {
      return;
    }
    if (audioMode === 'full' && fullSongsLoadedKeyRef.current === baseQueryKey) {
      return;
    }

    if (musicCacheRef.current[cacheKey]) {
      const cached = musicCacheRef.current[cacheKey];
      if (audioMode === 'shorts') {
        setShortsList(cached.tracks);
        setShortsPage(cached.page || 1);
        setHasMoreShorts(cached.hasMore);
        setIsLoadingShorts(false);
        shortsLoadedKeyRef.current = baseQueryKey;
      } else {
        setFullSongsList(cached.tracks);
        setFullSongsPage(cached.page || 1);
        setHasMoreFullSongs(cached.hasMore);
        setIsLoadingFullSongs(false);
        fullSongsLoadedKeyRef.current = baseQueryKey;
      }
      setMusicFetchOffline(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const delayMs = trimmed ? 400 : 0;
    const targetMode = audioMode;

    if (targetMode === 'shorts') {
      setIsLoadingShorts(true);
    } else {
      setIsLoadingFullSongs(true);
    }
    setMusicFetchOffline(false);

    const timer = window.setTimeout(async () => {
      try {
        const result = await fetchMusicTracksByMode(queryTerm, {
          mode: targetMode,
          page: 1,
          categoryId: catObj?.id,
          accent: catObj?.accent || '#FF3B5C',
          signal: controller.signal,
        });
        if (cancelled) return;
        const deduped: AudioTrack[] = [];
        const seen = new Set<string>();
        result.tracks.forEach((item) => {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            deduped.push(item);
          }
        });
        if (deduped.length > 0) {
          musicCacheRef.current[cacheKey] = {
            tracks: deduped,
            hasMore: result.hasMore,
            page: 1,
          };
        }
        if (targetMode === 'shorts') {
          setShortsList(deduped);
          setShortsPage(1);
          setHasMoreShorts(result.hasMore);
          setIsLoadingShorts(false);
          shortsLoadedKeyRef.current = baseQueryKey;
        } else {
          setFullSongsList(deduped);
          setFullSongsPage(1);
          setHasMoreFullSongs(result.hasMore);
          setIsLoadingFullSongs(false);
          fullSongsLoadedKeyRef.current = baseQueryKey;
        }
      } catch (err) {
        if (cancelled || (err instanceof Error && err.name === 'AbortError')) return;
        const matched = filterAndRankMusicTracks(
          MUSIC_STORE_TRACKS,
          trimmed || catObj?.searchTerm || '',
          {
            categoryId: catObj?.id,
            strict: Boolean(trimmed),
          }
        );
        let fallback: AudioTrack[] = matched.map((t, idx) => ({
          ...t,
          id: targetMode === 'full' ? `full-offline-${t.id}` : `short-offline-${t.id}`,
          isShort: targetMode === 'shorts',
          mode: targetMode,
          duration:
            targetMode === 'full'
              ? Math.max(205, Math.min(375, Math.round(t.duration * 7) + idx * 14))
              : getShortClipDuration(t.id, t.duration),
        }));
        if (trimmed && fallback.length < 10) {
          const needed = 10 - fallback.length;
          const extra = generateDynamicMatchingTracks(trimmed, {
            page: 1,
            mode: targetMode,
            categoryId: catObj?.id,
            accent: catObj?.accent,
            count: needed,
            existingCount: fallback.length,
          });
          const seenKeys = new Set(fallback.map((t) => `${t.title.toLowerCase()}::${t.artist.toLowerCase()}`));
          extra.forEach((item) => {
            const key = `${item.title.toLowerCase()}::${item.artist.toLowerCase()}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              fallback.push(item);
            }
          });
          if (fallback.length < 10) {
            const padMore = generateDynamicMatchingTracks(trimmed, {
              page: 2,
              mode: targetMode,
              categoryId: catObj?.id,
              accent: catObj?.accent,
              count: 10 - fallback.length,
              existingCount: fallback.length + 10,
            });
            fallback = [...fallback, ...padMore].slice(0, Math.max(10, fallback.length));
          }
        }
        if (targetMode === 'shorts') {
          setShortsList(fallback);
          setHasMoreShorts(false);
          setIsLoadingShorts(false);
          shortsLoadedKeyRef.current = baseQueryKey;
        } else {
          setFullSongsList(fallback);
          setHasMoreFullSongs(false);
          setIsLoadingFullSongs(false);
          fullSongsLoadedKeyRef.current = baseQueryKey;
        }
        setMusicFetchOffline(true);
      }
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [showMusicStoreModal, selectedAudioCategory, audioSearch, audioMode]);

  const loadMoreShorts = useCallback(async () => {
    if (audioMode !== 'shorts' || isLoadingShorts || shortsLoadingMore || !hasMoreShorts || musicFetchOffline) {
      return;
    }
    const trimmed = audioSearch.trim();
    const catObj = selectedAudioCategory
      ? MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory) || null
      : null;
    if (!trimmed && !catObj) return;

    const queryTerm = trimmed || catObj!.searchTerm;
    const cacheKey = `shorts:${trimmed ? `q:${trimmed.toLowerCase()}` : `cat:${catObj!.id}`}`;
    const nextPage = shortsPage + 1;
    setShortsLoadingMore(true);

    try {
      let result = await fetchMusicTracksByMode(queryTerm, {
        mode: 'shorts',
        page: nextPage,
        categoryId: catObj?.id,
        accent: catObj?.accent || '#FF3B5C',
      });

      const existingIds = new Set(shortsList.map((item) => item.id));
      let freshTracks = result.tracks.filter((item) => !existingIds.has(item.id));

      if (freshTracks.length === 0) {
        result = await fetchMusicTracksByMode(queryTerm, {
          mode: 'shorts',
          page: nextPage,
          categoryId: catObj?.id,
          accent: catObj?.accent || '#FF3B5C',
          subQueryIndex: nextPage,
        });
        freshTracks = result.tracks.filter((item) => !existingIds.has(item.id));
      }

      setShortsPage(nextPage);
      setHasMoreShorts(result.hasMore);
      if (freshTracks.length > 0) {
        setShortsList((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          freshTracks.forEach((item) => {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          });
          musicCacheRef.current[cacheKey] = {
            tracks: merged,
            hasMore: result.hasMore,
            page: nextPage,
          };
          return merged;
        });
      } else {
        setHasMoreShorts(false);
      }
    } catch {
      setHasMoreShorts(false);
    } finally {
      setShortsLoadingMore(false);
    }
  }, [
    audioMode,
    audioSearch,
    hasMoreShorts,
    isLoadingShorts,
    musicFetchOffline,
    selectedAudioCategory,
    shortsList,
    shortsLoadingMore,
    shortsPage,
  ]);

  const loadMoreFullSongs = useCallback(async () => {
    if (audioMode !== 'full' || isLoadingFullSongs || fullSongsLoadingMore || !hasMoreFullSongs || musicFetchOffline) {
      return;
    }
    const trimmed = audioSearch.trim();
    const catObj = selectedAudioCategory
      ? MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory) || null
      : null;
    if (!trimmed && !catObj) return;

    const queryTerm = trimmed || catObj!.searchTerm;
    const cacheKey = `full:${trimmed ? `q:${trimmed.toLowerCase()}` : `cat:${catObj!.id}`}`;
    const nextPage = fullSongsPage + 1;
    setFullSongsLoadingMore(true);

    try {
      let result = await fetchMusicTracksByMode(queryTerm, {
        mode: 'full',
        page: nextPage,
        categoryId: catObj?.id,
        accent: catObj?.accent || '#FF3B5C',
      });

      const existingIds = new Set(fullSongsList.map((item) => item.id));
      let freshTracks = result.tracks.filter((item) => !existingIds.has(item.id));

      if (freshTracks.length === 0) {
        result = await fetchMusicTracksByMode(queryTerm, {
          mode: 'full',
          page: nextPage,
          categoryId: catObj?.id,
          accent: catObj?.accent || '#FF3B5C',
          subQueryIndex: nextPage,
        });
        freshTracks = result.tracks.filter((item) => !existingIds.has(item.id));
      }

      setFullSongsPage(nextPage);
      setHasMoreFullSongs(result.hasMore);
      if (freshTracks.length > 0) {
        setFullSongsList((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          freshTracks.forEach((item) => {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          });
          musicCacheRef.current[cacheKey] = {
            tracks: merged,
            hasMore: result.hasMore,
            page: nextPage,
          };
          return merged;
        });
      } else {
        setHasMoreFullSongs(false);
      }
    } catch {
      setHasMoreFullSongs(false);
    } finally {
      setFullSongsLoadingMore(false);
    }
  }, [
    audioMode,
    audioSearch,
    fullSongsList,
    fullSongsLoadingMore,
    fullSongsPage,
    hasMoreFullSongs,
    isLoadingFullSongs,
    musicFetchOffline,
    selectedAudioCategory,
  ]);

  const togglePreviewTrack = (trk: AudioTrack) => {
    if (previewTrackId === trk.id) {
      stopPreviewAudio();
      return;
    }
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (previewTickRef.current !== null) {
      window.clearInterval(previewTickRef.current);
      previewTickRef.current = null;
    }
    if (isPlaying) setIsPlaying(false);
    const isFull = trk.mode === 'full' || trk.isShort === false;
    const targetDurSec = isFull
      ? Math.max(60, Math.round(Number(trk.duration) || 240))
      : getShortClipDuration(trk.id, trk.duration);
    studioAudio.start(
      trk.id,
      Math.max(0.55, editorState.musicVolume),
      trk.objectUrl || trk.previewUrl || trk.audioUrl || undefined,
      0,
      trk.title
    );
    setPreviewTrackId(trk.id);
    setPreviewDurationSec(targetDurSec);
    setPreviewElapsedSec(0);
    const startedAt = Date.now();
    previewTickRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      if (elapsed >= targetDurSec) {
        stopPreviewAudio();
      } else {
        setPreviewElapsedSec(elapsed);
      }
    }, 250);
    previewTimerRef.current = window.setTimeout(() => {
      stopPreviewAudio();
    }, targetDurSec * 1000);
  };

  const applyStoreTrack = (trk: AudioTrack) => {
    stopPreviewAudio();
    const playableUrl = trk.previewUrl || trk.audioUrl || null;
    const isFullTrack = trk.mode === 'full' || trk.isShort === false;
    const trackDur = Number(
      (isFullTrack
        ? Math.max(60, Number(trk.duration) || 240)
        : getShortClipDuration(trk.id, trk.duration)
      ).toFixed(1)
    );
    const normalizedTrack: AudioTrack = {
      ...trk,
      duration: trackDur,
      mode: trk.mode || (trk.isShort === false ? 'full' : 'shorts'),
      isShort: trk.isShort !== undefined ? trk.isShort : trk.mode !== 'full',
      previewUrl: playableUrl,
      audioUrl: playableUrl,
    };
    const replaceId = replacingAudioSegIdRef.current;
    replacingAudioSegIdRef.current = null;
    const newSegId = createLayerId('music');
    let selectedSegId = newSegId;

    setEditorState((prev) => {
      const existing = Array.isArray(prev.audioSegments) ? prev.audioSegments : [];
      if (replaceId && existing.some((s) => s.id === replaceId)) {
        selectedSegId = replaceId;
        const nextSegs = existing.map((s) =>
          s.id === replaceId
            ? {
                ...s,
                track: normalizedTrack,
                endTime: Number((s.startTime + trackDur).toFixed(1)),
                sourceStart: 0,
              }
            : s
        );
        return {
          ...prev,
          audioTrack: nextSegs[0]?.track || normalizedTrack,
          audioSegments: nextSegs,
          audioTrimStart: nextSegs[0]?.startTime ?? 0,
          audioTrimEnd: nextSegs[0]?.endTime ?? trackDur,
        };
      }
      const isInitialOnly =
        existing.length === 1 &&
        (existing[0].id === 'music_init_1' || existing[0].id === 'aud-seg-init');
      const startAt =
        existing.length === 0 || isInitialOnly
          ? 0
          : Number(Math.max(0, currentTimeRef.current || 0).toFixed(1));
      const endAt = Number((startAt + trackDur).toFixed(1));
      const nextSeg = {
        id: newSegId,
        track: normalizedTrack,
        startTime: startAt,
        endTime: endAt,
        sourceStart: 0,
        zIndex: getNextZIndex(prev),
      };
      const nextSegs = isInitialOnly ? [nextSeg] : [...existing, nextSeg];
      return {
        ...prev,
        audioTrack: nextSegs[0]?.track || normalizedTrack,
        audioSegments: nextSegs,
        audioTrimStart: nextSegs[0]?.startTime ?? 0,
        audioTrimEnd: nextSegs[0]?.endTime ?? nextSeg.endTime,
      };
    });
    setSelectedOverlayId(null);
    setSelectedLayer({ kind: 'audio', id: selectedSegId });
    setShowMusicStoreModal(false);
    setSelectedAudioCategory(null);
    setAudioSearch('');
    showToast(`Added "${normalizedTrack.title}" (${formatDurationMMSS(trackDur)})`);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopPreviewAudio();
    const blobKey = `mblob_aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    saveMediaBlobToDb(blobKey, file, file.name).catch(() => {});
    const objectUrl = URL.createObjectURL(file);
    const audioEl = new Audio(objectUrl);
    const applyLoadedTrack = (rawDur: number) => {
      const dur = Number.isFinite(rawDur) && rawDur > 0 ? Number(rawDur.toFixed(1)) : 24;
      const customId = createLayerId('audio');
      const newSegId = createLayerId('music');
      const replaceId = replacingAudioSegIdRef.current;
      replacingAudioSegIdRef.current = null;
      let selectedSegId = newSegId;
      const customTrack: AudioTrack = {
        id: customId,
        title: file.name,
        artist: 'Phone Storage',
        tag: 'Uploaded · Custom Audio',
        duration: dur,
        bpm: 100,
        accent: '#A855F7',
        isCustom: true,
        objectUrl,
        audioUrl: null,
        blobKey,
      };
      setEditorState((prev) => {
        const existing = Array.isArray(prev.audioSegments) ? prev.audioSegments : [];
        if (replaceId && existing.some((s) => s.id === replaceId)) {
          selectedSegId = replaceId;
          const nextSegs = existing.map((s) =>
            s.id === replaceId
              ? {
                  ...s,
                  track: customTrack,
                  endTime: Number((s.startTime + dur).toFixed(1)),
                  sourceStart: 0,
                }
              : s
          );
          return {
            ...prev,
            audioTrack: nextSegs[0]?.track || customTrack,
            audioSegments: nextSegs,
            audioTrimStart: nextSegs[0]?.startTime ?? 0,
            audioTrimEnd: nextSegs[0]?.endTime ?? dur,
          };
        }
        const isInitialOnly =
          existing.length === 1 &&
          (existing[0].id === 'music_init_1' || existing[0].id === 'aud-seg-init');
        const startAt =
          existing.length === 0 || isInitialOnly
            ? 0
            : Number(Math.max(0, currentTimeRef.current || 0).toFixed(1));
        const endAt = Number((startAt + dur).toFixed(1));
        const nextSeg = {
          id: newSegId,
          track: customTrack,
          startTime: startAt,
          endTime: endAt,
          sourceStart: 0,
          zIndex: getNextZIndex(prev),
        };
        const nextSegs = isInitialOnly ? [nextSeg] : [...existing, nextSeg];
        return {
          ...prev,
          audioTrack: nextSegs[0]?.track || customTrack,
          audioSegments: nextSegs,
          audioTrimStart: nextSegs[0]?.startTime ?? 0,
          audioTrimEnd: nextSegs[0]?.endTime ?? nextSeg.endTime,
        };
      });
      setSelectedOverlayId(null);
      setSelectedLayer({ kind: 'audio', id: selectedSegId });
      setShowMusicStoreModal(false);
      setSelectedAudioCategory(null);
      setAudioSearch('');
      showToast(`Added "${file.name}" (${formatDurationMMSS(dur)})`);
    };
    audioEl.addEventListener('loadedmetadata', () => applyLoadedTrack(audioEl.duration), { once: true });
    audioEl.addEventListener('error', () => applyLoadedTrack(24), { once: true });
    e.target.value = '';
  };

  const handlePipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobKey = `mblob_pip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    saveMediaBlobToDb(blobKey, file, file.name).catch(() => {});
    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    const id = createLayerId('pip');
    const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
    setEditorState((prev) => {
      const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
      const offset = (prevPips.length % 4) * 14;
      const nextPip: PipOverlay = {
        id,
        src: url,
        blobKey,
        type: isVideo ? 'video' : 'photo',
        x: 42 - offset,
        y: -76 + offset,
        scale: 1,
        rotation: 0,
        rounded: true,
        opacity: 1,
        blendMode: 'normal',
        startTime: 0,
        endTime: defaultEnd,
        zIndex: getNextZIndex(prev),
      };
      const nextPips = [...prevPips, nextPip];
      return {
        ...prev,
        pips: nextPips,
        pip: nextPips[0] || null,
      };
    });
    setSelectedOverlayId(id);
    setSelectedLayer({ kind: 'pip', id });
    e.target.value = '';
  };

  const addSamplePip = () => {
    const id = createLayerId('pip');
    const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
    setEditorState((prev) => {
      const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
      const offset = (prevPips.length % 4) * 14;
      const nextPip: PipOverlay = {
        id,
        src: SAMPLE_IMAGES.jaipur,
        type: 'photo',
        x: 42 - offset,
        y: -76 + offset,
        scale: 1,
        rotation: 0,
        rounded: true,
        opacity: 1,
        blendMode: 'normal',
        startTime: 0,
        endTime: defaultEnd,
        zIndex: getNextZIndex(prev),
      };
      const nextPips = [...prevPips, nextPip];
      return {
        ...prev,
        pips: nextPips,
        pip: nextPips[0] || null,
      };
    });
    setSelectedOverlayId(id);
    setSelectedLayer({ kind: 'pip', id });
  };

  const addBlurSegment = useCallback(
    (shape: BlurShape = 'square') => {
      const id = createLayerId('blur');
      const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
      setEditorState((prev) => {
        const prevBlurs = Array.isArray(prev.blurSegments) ? prev.blurSegments : [];
        const offset = (prevBlurs.length % 4) * 16;
        const nextBlur: BlurSegment = {
          id,
          shape,
          intensity: 65,
          x: offset - 12,
          y: offset - 12,
          boxWidth: 96,
          scale: 1,
          rotation: 0,
          startTime: 0,
          endTime: defaultEnd,
          zIndex: getNextZIndex(prev),
        };
        return {
          ...prev,
          blurSegments: [...prevBlurs, nextBlur],
        };
      });
      setSelectedOverlayId(id);
      setSelectedLayer({ kind: 'blur', id });
    },
    [getNextZIndex, setEditorState, totalDuration]
  );

  const handleCustomStickerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobKey = `mblob_stk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    saveMediaBlobToDb(blobKey, file, file.name).catch(() => {});
    const url = URL.createObjectURL(file);
    const id = createLayerId('sticker');
    const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
    setEditorState((prev) => ({
      ...prev,
      stickers: [
        ...prev.stickers,
        {
          id,
          imageUri: url,
          blobKey,
          x: ((prev.stickers.length % 5) - 2) * 14,
          y: ((prev.stickers.length % 4) - 1) * 14,
          scale: 1,
          rotation: 0,
          startTime: 0,
          endTime: defaultEnd,
          zIndex: getNextZIndex(prev),
        },
      ],
    }));
    setSelectedOverlayId(id);
    setSelectedLayer({ kind: 'sticker', id });
    setShowStickerStoreModal(false);
    showToast(`Added photo sticker "${file.name}"`);
    e.target.value = '';
  };

  const addSticker = (emoji: string, effect3d: StickerEffect3dId = 'gloss') => {
    const id = createLayerId('sticker');
    const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
    setEditorState((prev) => ({
      ...prev,
      stickers: [
        ...prev.stickers,
        {
          id,
          emoji,
          effect3d,
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          startTime: 0,
          endTime: defaultEnd,
          zIndex: getNextZIndex(prev),
        },
      ],
    }));
    setSelectedOverlayId(id);
    setSelectedLayer({ kind: 'sticker', id });
    setShowStickerStoreModal(false);
  };

  const addImageSticker = (imageUri: string, label = 'GIF Sticker') => {
    const id = createLayerId('sticker');
    const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
    setEditorState((prev) => ({
      ...prev,
      stickers: [
        ...prev.stickers,
        {
          id,
          imageUri,
          label,
          x: 0,
          y: 0,
          scale: 1,
          rotation: 0,
          startTime: 0,
          endTime: defaultEnd,
          zIndex: getNextZIndex(prev),
        },
      ],
    }));
    setSelectedOverlayId(id);
    setSelectedLayer({ kind: 'sticker', id });
    setShowStickerStoreModal(false);
  };

  const addEffectSpotSegment = useCallback(
    (meta: {
      effectId?: EffectId;
      animationId?: EditorState['animationId'];
      animationDuration?: number;
      label: string;
      glyph: string;
      accent: string;
    }) => {
      const safeTotal = Math.max(0.5, totalDuration);
      const rawCur = Math.max(0, currentTimeRef.current || 0);
      const start = Number(
        Math.max(
          0,
          Math.min(
            Math.max(0, safeTotal - 0.5),
            rawCur > safeTotal - 0.6 ? Math.max(0, safeTotal - 2.0) : rawCur
          )
        ).toFixed(1)
      );
      const end = Number(Math.min(safeTotal, Math.max(start + 0.5, start + 2.0)).toFixed(1));
      const newId = createLayerId('effect');
      setEditorState((prev) => {
        const nextSeg: EffectSegment = {
          id: newId,
          effectId: meta.effectId,
          animationId: meta.animationId,
          animationDuration: meta.animationDuration,
          label: meta.label,
          glyph: meta.glyph,
          accent: meta.accent,
          startTime: start,
          endTime: end,
          zIndex: getNextZIndex(prev),
        };
        return {
          ...prev,
          effectId: 'none',
          animationId: 'none',
          clips: prev.clips.map((c) => (c.effectId && c.effectId !== 'none' ? { ...c, effectId: 'none' } : c)),
          effectSegments: [...(prev.effectSegments || []), nextSeg],
        };
      });
      setSelectedOverlayId(null);
      setSelectedLayer({ kind: 'effect', id: newId });
      showToast(`Added ${meta.glyph} ${meta.label} (${(end - start).toFixed(1)}s) at ${formatTime(start)}`);
    },
    [getNextZIndex, setEditorState, totalDuration]
  );

  const addFrameSegment = useCallback(
    (preset: AnimatedFramePreset) => {
      const id = createLayerId('frame');
      const defaultEnd = Number(Math.max(1, totalDuration).toFixed(1));
      setEditorState((prev) => {
        const nextSeg: FrameSegment = {
          id,
          frame: preset,
          startTime: 0,
          endTime: defaultEnd,
          zIndex: getNextZIndex(prev),
        };
        return {
          ...prev,
          frameSegments: [...(prev.frameSegments || []), nextSeg],
        };
      });
      setSelectedOverlayId(null);
      setSelectedLayer({ kind: 'frame', id });
      setShowFrameStoreModal(false);
      showToast(`Added "${preset.name}" frame layer`);
    },
    [getNextZIndex, setEditorState, totalDuration]
  );

  const updateLayerTiming = useCallback(
    (
      kind: 'audio' | 'text' | 'sticker' | 'pip' | 'effect' | 'frame' | 'blur',
      id: string,
      nextStart: number,
      nextEnd: number
    ) => {
      const clampedStart = Number(Math.max(0, nextStart).toFixed(1));
      setEditorState((prev) => {
        if (kind === 'audio') {
          const baseSegs = Array.isArray(prev.audioSegments)
            ? prev.audioSegments
            : prev.audioTrack
            ? [
                {
                  id: prev.audioTrack.id || 'aud-seg-1',
                  track: prev.audioTrack,
                  startTime: prev.audioTrimStart ?? 0,
                  endTime: prev.audioTrimEnd ?? Math.max(totalDuration, prev.audioTrack.duration || 10),
                  sourceStart: 0,
                },
              ]
            : [];
          const nextSegs = baseSegs.map((seg) => {
            if (seg.id !== id) return seg;
            const prevDur = seg.endTime - seg.startTime;
            const rawEnd = Math.max(clampedStart + 0.2, nextEnd);
            const segMaxEnd = Math.max(
              totalDuration,
              seg.endTime,
              seg.startTime + Math.max(0.5, (seg.track?.duration || 240) - (seg.sourceStart || 0))
            );
            const finalEnd = Number(Math.min(segMaxEnd, rawEnd).toFixed(1));
            const nextDur = finalEnd - clampedStart;
            const isWholeBarSlide =
              Math.abs(nextDur - prevDur) < 0.15 && Math.abs(finalEnd - seg.endTime) > 0.05;
            const deltaStart = isWholeBarSlide ? 0 : clampedStart - seg.startTime;
            const nextSourceStart = Math.max(0, Number(((seg.sourceStart || 0) + deltaStart).toFixed(2)));
            return { ...seg, startTime: clampedStart, endTime: finalEnd, sourceStart: nextSourceStart };
          });
          return {
            ...prev,
            audioSegments: nextSegs,
            audioTrack: nextSegs[0]?.track || null,
            audioTrimStart: nextSegs[0]?.startTime ?? 0,
            audioTrimEnd: nextSegs[0]?.endTime ?? 0,
          };
        }
        const minLen = kind === 'effect' || kind === 'frame' ? 0.5 : 0.2;
        const clampedEnd = Number(
          Math.min(Math.max(minLen, totalDuration), Math.max(clampedStart + minLen, nextEnd)).toFixed(1)
        );
        if (kind === 'effect') {
          return {
            ...prev,
            effectSegments: (prev.effectSegments || []).map((ef) =>
              ef.id === id ? { ...ef, startTime: clampedStart, endTime: clampedEnd } : ef
            ),
          };
        }
        if (kind === 'frame') {
          return {
            ...prev,
            frameSegments: (prev.frameSegments || []).map((fr) =>
              fr.id === id ? { ...fr, startTime: clampedStart, endTime: clampedEnd } : fr
            ),
          };
        }
        if (kind === 'blur') {
          return {
            ...prev,
            blurSegments: (prev.blurSegments || []).map((bl) =>
              bl.id === id ? { ...bl, startTime: clampedStart, endTime: clampedEnd } : bl
            ),
          };
        }
        if (kind === 'pip') {
          const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
          const nextPips = prevPips.map((p) =>
            p.id === id ? { ...p, startTime: clampedStart, endTime: clampedEnd } : p
          );
          return { ...prev, pips: nextPips, pip: nextPips[0] || null };
        }
        if (kind === 'text') {
          return {
            ...prev,
            texts: prev.texts.map((t) =>
              t.id === id ? { ...t, startTime: clampedStart, endTime: clampedEnd } : t
            ),
          };
        }
        if (kind === 'sticker') {
          return {
            ...prev,
            stickers: prev.stickers.map((s) =>
              s.id === id ? { ...s, startTime: clampedStart, endTime: clampedEnd } : s
            ),
          };
        }
        return prev;
      });
    },
    [setEditorState, totalDuration]
  );

  const openInlineTextEditor = useCallback(
    (existingId?: string) => {
      if (skipEditMode) return;
      if (existingId && inlineTextSession && inlineTextSession.id === existingId) {
        setInlineTextSubTab('none');
        window.setTimeout(() => inlineInputRef.current?.focus(), 40);
        return;
      }

      if (existingId) {
        const found = editorState.texts.find((t) => t.id === existingId);
        if (!found) return;
        setActiveTool(null);
        setSelectedOverlayId(existingId);
        setSelectedLayer({ kind: 'text', id: existingId });
        setInlineTextSubTab('none');
        setInlineColorTarget('fill');
        setInlineTextSession({
          id: existingId,
          isNew: false,
          draft: {
            ...found,
            align: found.align || 'center',
            textAnim: found.textAnim || 'none',
            boxWidth: found.boxWidth || 196,
          },
        });
      } else {
        const id = createLayerId('text');
        const defaultEnd = Number(Math.max(2, totalDuration).toFixed(1));
        const fresh: TextOverlay = {
          id,
          text: '',
          color: '#FFFFFF',
          bgColor: '#FF3B5C',
          borderColor: '#09090B',
          bgStyle: 'none',
          fontStyle: 'modern',
          align: 'center',
          textAnim: 'none',
          boxWidth: 196,
          x: 0,
          y: ((editorState.texts.length % 4) - 1) * 18,
          scale: 1,
          rotation: 0,
          startTime: 0,
          endTime: defaultEnd,
          zIndex: getNextZIndex(editorState),
        };
        setActiveTool(null);
        setSelectedOverlayId(id);
        setSelectedLayer({ kind: 'text', id });
        setInlineTextSubTab('none');
        setInlineColorTarget('fill');
        setInlineTextSession({ id, isNew: true, draft: fresh });
      }
      window.setTimeout(() => inlineInputRef.current?.focus(), 40);
    },
    [editorState, getNextZIndex, inlineTextSession, skipEditMode, totalDuration]
  );

  const updateInlineDraft = useCallback(
    (patch: Partial<TextOverlay>) => {
      setInlineTextSession((prev) =>
        prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev
      );
    },
    []
  );

  const cancelInlineText = useCallback(() => {
    setInlineTextSession(null);
    setInlineTextSubTab('none');
    setSelectedOverlayId(null);
  }, []);

  const confirmInlineText = useCallback(() => {
    if (!inlineTextSession) return;
    const trimmed = inlineTextSession.draft.text.trim();
    if (!trimmed) {
      if (!inlineTextSession.isNew) {
        setEditorState((prev) => ({
          ...prev,
          texts: prev.texts.filter((t) => t.id !== inlineTextSession.id),
        }));
      }
      setSelectedOverlayId(null);
      setInlineTextSession(null);
      setInlineTextSubTab('none');
      return;
    }

    const committed = { ...inlineTextSession.draft };
    setEditorState((prev) => {
      const exists = prev.texts.some((t) => t.id === committed.id);
      return {
        ...prev,
        texts: exists
          ? prev.texts.map((t) => (t.id === committed.id ? committed : t))
          : [...prev.texts, committed],
      };
    });
    setSelectedOverlayId(committed.id);
    setInlineTextSession(null);
    setInlineTextSubTab('none');
  }, [inlineTextSession, setEditorState]);

  const cycleInlineTextStyle = useCallback(() => {
    const order: TextOverlay['bgStyle'][] = ['none', 'label', 'outline', 'shadow'];
    setInlineTextSession((prev) => {
      if (!prev) return prev;
      const cur = order.indexOf(prev.draft.bgStyle);
      const next = order[(cur + 1) % order.length];
      return { ...prev, draft: { ...prev.draft, bgStyle: next } };
    });
  }, []);

  const cycleInlineTextAlign = useCallback(() => {
    const order: TextAlignId[] = ['center', 'left', 'right'];
    setInlineTextSession((prev) => {
      if (!prev) return prev;
      const cur = order.indexOf(prev.draft.align || 'center');
      const next = order[(cur + 1) % order.length];
      return { ...prev, draft: { ...prev.draft, align: next } };
    });
  }, []);

  const transformOverlay = useCallback(
    (id: string, { x, y, scale, rotation, boxWidth }: OverlayTransform) => {
      if (inlineTextSession && inlineTextSession.id === id) {
        setInlineTextSession((prev) =>
          prev
            ? {
                ...prev,
                draft: {
                  ...prev.draft,
                  x,
                  y,
                  scale: Math.max(0.4, Math.min(3.0, scale)),
                  rotation,
                  boxWidth: boxWidth ?? prev.draft.boxWidth,
                },
              }
            : prev
        );
        return;
      }

      setEditorState((prev) => {
        const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
        const hasMatchingPip = prevPips.some((p) => p.id === id);
        if (hasMatchingPip) {
          const nextPips = prevPips.map((p) =>
            p.id === id
              ? { ...p, x, y, scale: Math.max(0.4, Math.min(2.6, scale)), rotation }
              : p
          );
          return {
            ...prev,
            pips: nextPips,
            pip: nextPips[0] || null,
          };
        }
        return {
          ...prev,
          stickers: prev.stickers.map((s) =>
            s.id === id
              ? { ...s, x, y, scale: Math.max(0.4, Math.min(3.0, scale)), rotation }
              : s
          ),
          texts: prev.texts.map((t) =>
            t.id === id
              ? {
                  ...t,
                  x,
                  y,
                  scale: Math.max(0.4, Math.min(3.0, scale)),
                  rotation,
                  boxWidth: boxWidth ?? t.boxWidth,
                }
              : t
          ),
          blurSegments: (prev.blurSegments || []).map((b) =>
            b.id === id
              ? {
                  ...b,
                  x,
                  y,
                  scale: Math.max(0.4, Math.min(3.0, scale)),
                  rotation,
                  boxWidth: boxWidth ?? b.boxWidth,
                }
              : b
          ),
        };
      });
    },
    [inlineTextSession, setEditorState]
  );

  const scaleOverlay = useCallback(
    (id: string, delta: number) => {
      if (inlineTextSession && inlineTextSession.id === id) {
        setInlineTextSession((prev) =>
          prev
            ? {
                ...prev,
                draft: {
                  ...prev.draft,
                  scale: Math.max(0.4, Math.min(3.0, prev.draft.scale + delta)),
                },
              }
            : prev
        );
        return;
      }

      setEditorState((prev) => {
        const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
        if (prevPips.some((p) => p.id === id)) {
          const nextPips = prevPips.map((p) =>
            p.id === id ? { ...p, scale: Math.max(0.4, Math.min(2.6, p.scale + delta)) } : p
          );
          return { ...prev, pips: nextPips, pip: nextPips[0] || null };
        }
        return {
          ...prev,
          stickers: prev.stickers.map((s) =>
            s.id === id ? { ...s, scale: Math.max(0.4, Math.min(3.0, s.scale + delta)) } : s
          ),
          texts: prev.texts.map((t) =>
            t.id === id ? { ...t, scale: Math.max(0.4, Math.min(3.0, t.scale + delta)) } : t
          ),
          blurSegments: (prev.blurSegments || []).map((b) =>
            b.id === id ? { ...b, scale: Math.max(0.4, Math.min(3.0, b.scale + delta)) } : b
          ),
        };
      });
    },
    [inlineTextSession, setEditorState]
  );

  const rotateOverlay = useCallback(
    (id: string, rotation: number) => {
      setEditorState((prev) => {
        const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
        const nextPips = prevPips.map((p) => (p.id === id ? { ...p, rotation } : p));
        return {
          ...prev,
          pips: nextPips,
          pip: nextPips[0] || null,
          stickers: prev.stickers.map((s) => (s.id === id ? { ...s, rotation } : s)),
          texts: prev.texts.map((t) => (t.id === id ? { ...t, rotation } : t)),
          blurSegments: (prev.blurSegments || []).map((b) =>
            b.id === id ? { ...b, rotation } : b
          ),
        };
      });
    },
    [setEditorState]
  );

  const duplicateOverlay = useCallback(
    (id: string) => {
      const stk = editorState.stickers.find((s) => s.id === id);
      if (stk) {
        const copyId = createLayerId('sticker');
        setEditorState((prev) => ({
          ...prev,
          stickers: [
            ...prev.stickers,
            { ...stk, id: copyId, x: stk.x + 22, y: stk.y + 22, zIndex: getNextZIndex(prev) },
          ],
        }));
        setSelectedOverlayId(copyId);
        setSelectedLayer({ kind: 'sticker', id: copyId });
        return;
      }
      const txt = editorState.texts.find((t) => t.id === id);
      if (txt) {
        const copyId = createLayerId('text');
        setEditorState((prev) => ({
          ...prev,
          texts: [
            ...prev.texts,
            { ...txt, id: copyId, x: txt.x + 20, y: txt.y + 24, zIndex: getNextZIndex(prev) },
          ],
        }));
        setSelectedOverlayId(copyId);
        setSelectedLayer({ kind: 'text', id: copyId });
        return;
      }
      const pipItem = effectivePips.find((p) => p.id === id);
      if (pipItem) {
        const copyId = createLayerId('pip');
        setEditorState((prev) => {
          const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
          const nextPips = [
            ...prevPips,
            { ...pipItem, id: copyId, x: pipItem.x + 18, y: pipItem.y + 18, zIndex: getNextZIndex(prev) },
          ];
          return { ...prev, pips: nextPips, pip: nextPips[0] || null };
        });
        setSelectedOverlayId(copyId);
        setSelectedLayer({ kind: 'pip', id: copyId });
        return;
      }
      const blurItem = effectiveBlurSegments.find((b) => b.id === id);
      if (blurItem) {
        const copyId = createLayerId('blur');
        setEditorState((prev) => ({
          ...prev,
          blurSegments: [
            ...(prev.blurSegments || []),
            { ...blurItem, id: copyId, x: blurItem.x + 20, y: blurItem.y + 20, zIndex: getNextZIndex(prev) },
          ],
        }));
        setSelectedOverlayId(copyId);
        setSelectedLayer({ kind: 'blur', id: copyId });
      }
    },
    [editorState.stickers, editorState.texts, effectivePips, effectiveBlurSegments, getNextZIndex, setEditorState]
  );

  const deleteOverlay = useCallback(
    (id: string) => {
      if (inlineTextSession && inlineTextSession.id === id) {
        if (!inlineTextSession.isNew) {
          setEditorState((prev) => ({
            ...prev,
            texts: prev.texts.filter((t) => t.id !== id),
          }));
        }
        setInlineTextSession(null);
        setInlineTextSubTab('none');
        setSelectedOverlayId(null);
        setSelectedLayer((prev) => (prev && prev.id === id ? null : prev));
        return;
      }

      setEditorState((prev) => {
        const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
        const nextPips = prevPips.filter((p) => p.id !== id);
        return {
          ...prev,
          pips: nextPips,
          pip: nextPips[0] || null,
          stickers: prev.stickers.filter((s) => s.id !== id),
          texts: prev.texts.filter((t) => t.id !== id),
          blurSegments: (prev.blurSegments || []).filter((b) => b.id !== id),
        };
      });
      setSelectedOverlayId(null);
      setSelectedLayer((prev) => (prev && prev.id === id ? null : prev));
    },
    [inlineTextSession, setEditorState]
  );

  const handleSelectCanvasOverlay = useCallback(
    (id: string) => {
      setSelectedOverlayId(id);
      if (editorState.texts.some((t) => t.id === id)) {
        setSelectedLayer({ kind: 'text', id });
        return;
      }
      if (editorState.stickers.some((s) => s.id === id)) {
        setSelectedLayer({ kind: 'sticker', id });
        return;
      }
      if (effectivePips.some((p) => p.id === id)) {
        setSelectedLayer({ kind: 'pip', id });
        return;
      }
      if (effectiveBlurSegments.some((b) => b.id === id)) {
        setSelectedLayer({ kind: 'blur', id });
      }
    },
    [editorState.stickers, editorState.texts, effectivePips, effectiveBlurSegments]
  );

  const pushRecentColor = useCallback(
    (col: string) => {
      setEditorState((prev) => {
        const nextRecent = [col, ...(prev.recentColors || []).filter((c) => c !== col)].slice(0, 10);
        return { ...prev, recentColors: nextRecent };
      });
    },
    [setEditorState]
  );

  const updateClipTrimRange = useCallback(
    (clipId: string, nextTrimStart: number, nextTrimEnd: number) => {
      setEditorState((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => {
          if (c.id !== clipId) return c;
          const maxLimit =
            c.type === 'video'
              ? Math.max(0.5, c.maxDuration || c.duration || 12)
              : Math.max(c.maxDuration || 600, 600, nextTrimEnd + 120);
          const safeStart = Number(Math.max(0, Math.min(maxLimit - 0.5, nextTrimStart)).toFixed(1));
          const safeEnd = Number(Math.min(maxLimit, Math.max(safeStart + 0.5, nextTrimEnd)).toFixed(1));
          return {
            ...c,
            trimStart: safeStart,
            trimEnd: safeEnd,
            maxDuration: c.type === 'video' ? c.maxDuration : Math.max(c.maxDuration || 600, safeEnd),
          };
        }),
      }));
    },
    [setEditorState]
  );

  const resolveActiveCutTarget = useCallback(() => {
    if (selectedLayer) {
      if (selectedLayer.kind === 'audio' && effectiveAudioSegments.length > 0) {
        const seg = effectiveAudioSegments.find((s) => s.id === selectedLayer.id);
        if (seg) return { kind: 'audio' as const, item: seg, label: `♪ ${seg.track.title}` };
      }
      if (selectedLayer.kind === 'effect') {
        const ef = effectiveEffectSegments.find((e) => e.id === selectedLayer.id);
        if (ef) return { kind: 'effect' as const, item: ef, label: `${ef.glyph} ${ef.label}` };
      }
      if (selectedLayer.kind === 'frame') {
        const fr = effectiveFrameSegments.find((f) => f.id === selectedLayer.id);
        if (fr) return { kind: 'frame' as const, item: fr, label: `🖼️ ${fr.frame.name}` };
      }
      if (selectedLayer.kind === 'text') {
        const txt = editorState.texts.find((t) => t.id === selectedLayer.id);
        if (txt) return { kind: 'text' as const, item: txt, label: `T "${txt.text || 'Text'}"` };
      }
      if (selectedLayer.kind === 'sticker') {
        const stk = editorState.stickers.find((s) => s.id === selectedLayer.id);
        if (stk) {
          return {
            kind: 'sticker' as const,
            item: stk,
            label: stk.imageUri ? 'Custom Sticker' : `${stk.emoji || '⭐'} Sticker`,
          };
        }
      }
      if (selectedLayer.kind === 'pip') {
        const pipItem = effectivePips.find((p) => p.id === selectedLayer.id);
        if (pipItem) {
          return {
            kind: 'pip' as const,
            item: pipItem,
            label: pipItem.type === 'video' ? 'PIP Video' : 'PIP Photo',
          };
        }
      }
      if (selectedLayer.kind === 'blur') {
        const blurItem = effectiveBlurSegments.find((b) => b.id === selectedLayer.id);
        if (blurItem) {
          return {
            kind: 'blur' as const,
            item: blurItem,
            label: `💧 Blur (${blurItem.shape === 'round' ? 'Round' : 'Square'})`,
          };
        }
      }
    }
    if (selectedOverlayId) {
      const txt = editorState.texts.find((t) => t.id === selectedOverlayId);
      if (txt) return { kind: 'text' as const, item: txt, label: `T "${txt.text || 'Text'}"` };
      const stk = editorState.stickers.find((s) => s.id === selectedOverlayId);
      if (stk) {
        return {
          kind: 'sticker' as const,
          item: stk,
          label: stk.imageUri ? 'Custom Sticker' : `${stk.emoji || '⭐'} Sticker`,
        };
      }
      const pipItem = effectivePips.find((p) => p.id === selectedOverlayId);
      if (pipItem) {
        return {
          kind: 'pip' as const,
          item: pipItem,
          label: pipItem.type === 'video' ? 'PIP Video' : 'PIP Photo',
        };
      }
      const blurItem = effectiveBlurSegments.find((b) => b.id === selectedOverlayId);
      if (blurItem) {
        return {
          kind: 'blur' as const,
          item: blurItem,
          label: `💧 Blur (${blurItem.shape === 'round' ? 'Round' : 'Square'})`,
        };
      }
    }
    const targetClip = selectedClip || activeClipInfo.clip;
    if (targetClip) {
      return { kind: 'clip' as const, item: targetClip, label: targetClip.title || 'Media Clip' };
    }
    const activeCandidates = [
      ...effectiveBlurSegments
        .filter((b) => currentTime >= (b.startTime ?? 0) && currentTime <= (b.endTime ?? totalDuration))
        .map((b) => ({ kind: 'blur' as const, item: b, label: `💧 Blur`, z: b.zIndex || 0 })),
      ...effectiveFrameSegments
        .filter((f) => currentTime >= f.startTime && currentTime <= f.endTime)
        .map((f) => ({ kind: 'frame' as const, item: f, label: `🖼️ ${f.frame.name}`, z: f.zIndex || 0 })),
      ...effectiveEffectSegments
        .filter((e) => currentTime >= e.startTime && currentTime <= e.endTime)
        .map((e) => ({ kind: 'effect' as const, item: e, label: `${e.glyph} ${e.label}`, z: e.zIndex || 0 })),
      ...effectivePips
        .filter((p) => currentTime >= (p.startTime ?? 0) && currentTime <= (p.endTime ?? totalDuration))
        .map((p) => ({ kind: 'pip' as const, item: p, label: p.type === 'video' ? 'PIP Video' : 'PIP Photo', z: p.zIndex || 0 })),
      ...editorState.stickers
        .filter((s) => currentTime >= (s.startTime ?? 0) && currentTime <= (s.endTime ?? totalDuration))
        .map((s) => ({ kind: 'sticker' as const, item: s, label: s.imageUri ? 'Custom Sticker' : `${s.emoji || '⭐'} Sticker`, z: s.zIndex || 0 })),
      ...editorState.texts
        .filter((t) => currentTime >= (t.startTime ?? 0) && currentTime <= (t.endTime ?? totalDuration))
        .map((t) => ({ kind: 'text' as const, item: t, label: `T "${t.text || 'Text'}"`, z: t.zIndex || 0 })),
      ...effectiveAudioSegments
        .filter((a) => currentTime >= (a.startTime ?? 0) && currentTime <= (a.endTime ?? totalDuration))
        .map((a) => ({ kind: 'audio' as const, item: a, label: `♪ ${a.track.title}`, z: a.zIndex || 0 })),
    ].sort((a, b) => b.z - a.z);
    return activeCandidates[0] || null;
  }, [
    selectedLayer,
    selectedOverlayId,
    effectiveAudioSegments,
    effectiveEffectSegments,
    effectiveFrameSegments,
    effectiveBlurSegments,
    editorState.texts,
    editorState.stickers,
    effectivePips,
    selectedClip,
    activeClipInfo.clip,
    currentTime,
    totalDuration,
  ]);

  const getPrevGapForLayer = useCallback(
    (
      kind: 'audio' | 'effect' | 'frame' | 'text' | 'sticker' | 'pip' | 'blur',
      item: { id: string; startTime?: number; endTime?: number }
    ) => {
      const sTime = Number((item.startTime ?? 0).toFixed(1));
      const siblings =
        kind === 'audio'
          ? effectiveAudioSegments
          : kind === 'effect'
          ? effectiveEffectSegments
          : kind === 'frame'
          ? effectiveFrameSegments
          : kind === 'text'
          ? editorState.texts
          : kind === 'sticker'
          ? editorState.stickers
          : kind === 'blur'
          ? effectiveBlurSegments
          : effectivePips;
      let prevEnd = 0;
      for (const sib of siblings) {
        if (sib.id === item.id) continue;
        const e = Number((sib.endTime ?? 0).toFixed(1));
        if (e <= sTime + 0.05 && e > prevEnd) {
          prevEnd = e;
        }
      }
      const gap = Number((sTime - prevEnd).toFixed(1));
      return { prevEnd, gap };
    },
    [
      effectiveAudioSegments,
      effectiveEffectSegments,
      effectiveFrameSegments,
      effectiveBlurSegments,
      editorState.texts,
      editorState.stickers,
      effectivePips,
    ]
  );

  const snapLayerLeftToNeighbor = useCallback(
    (
      kind: 'audio' | 'effect' | 'frame' | 'text' | 'sticker' | 'pip' | 'blur',
      item: { id: string; startTime?: number; endTime?: number }
    ) => {
      const { prevEnd, gap } = getPrevGapForLayer(kind, item);
      if (gap <= 0.05) return;
      const dur = Math.max(
        kind === 'effect' || kind === 'frame' ? 0.5 : 0.2,
        (item.endTime ?? totalDuration) - (item.startTime ?? 0)
      );
      const nextEnd = Number((prevEnd + dur).toFixed(1));
      updateLayerTiming(kind, item.id, prevEnd, nextEnd);
      triggerHaptic(15);
      showToast(prevEnd === 0 ? 'Snapped to 0:00' : `Closed ${gap.toFixed(1)}s gap`);
    },
    [getPrevGapForLayer, totalDuration, updateLayerTiming, triggerHaptic]
  );

  const handleSplitSelectedAtPlayhead = () => {
    const target = resolveActiveCutTarget();
    if (!target) return;
    const playheadTime = Number(currentTime.toFixed(1));

    if (target.kind === 'audio') {
      const seg = target.item;
      const segStart = Number(Math.max(0, seg.startTime).toFixed(1));
      const segEnd = Number(Math.max(segStart + 0.2, seg.endTime).toFixed(1));
      if (!(playheadTime > segStart + 0.2 && playheadTime < segEnd - 0.2)) {
        showToast('Move playhead inside the selected song to cut');
        return;
      }
      const leftSeg = { ...seg, startTime: segStart, endTime: playheadTime };
      const rightSegId = createLayerId('music');
      const rightSeg = {
        ...seg,
        id: rightSegId,
        startTime: playheadTime,
        endTime: segEnd,
        sourceStart: Number(((seg.sourceStart || 0) + (playheadTime - segStart)).toFixed(2)),
      };
      setEditorState((prev) => {
        const baseSegs = Array.isArray(prev.audioSegments) ? prev.audioSegments : [seg];
        const idx = baseSegs.findIndex((s) => s.id === seg.id);
        const nextSegs = [...baseSegs];
        if (idx === -1) nextSegs.push(leftSeg, rightSeg);
        else nextSegs.splice(idx, 1, leftSeg, rightSeg);
        return {
          ...prev,
          audioSegments: nextSegs,
          audioTrack: nextSegs[0]?.track || prev.audioTrack,
          audioTrimStart: nextSegs[0]?.startTime ?? 0,
          audioTrimEnd: nextSegs[0]?.endTime ?? 0,
        };
      });
      setSelectedOverlayId(null);
      setSelectedLayer({ kind: 'audio', id: rightSegId });
      triggerHaptic(15);
      showToast(`Split "${seg.track.title}" at ${formatTime(playheadTime)}`);
      return;
    }

    if (target.kind === 'effect') {
      const ef = target.item;
      const eStart = Number(Math.max(0, ef.startTime).toFixed(1));
      const eEnd = Number(Math.min(totalDuration, Math.max(eStart + 0.5, ef.endTime)).toFixed(1));
      if (!(playheadTime >= eStart + 0.5 && playheadTime <= eEnd - 0.5)) {
        showToast('Effect segments need at least 0.5s on each side to split');
        return;
      }
      const leftEf = { ...ef, startTime: eStart, endTime: playheadTime };
      const rightEfId = createLayerId('effect');
      const rightEf = { ...ef, id: rightEfId, startTime: playheadTime, endTime: eEnd };
      setEditorState((prev) => {
        const list = prev.effectSegments || [];
        const idx = list.findIndex((item) => item.id === ef.id);
        if (idx === -1) return prev;
        const next = [...list];
        next.splice(idx, 1, leftEf, rightEf);
        return { ...prev, effectSegments: next };
      });
      setSelectedOverlayId(null);
      setSelectedLayer({ kind: 'effect', id: rightEfId });
      triggerHaptic(15);
      showToast(`Split "${ef.label}" at ${formatTime(playheadTime)}`);
      return;
    }

    if (target.kind === 'frame') {
      const fr = target.item;
      const fStart = Number(Math.max(0, fr.startTime).toFixed(1));
      const fEnd = Number(Math.min(totalDuration, Math.max(fStart + 0.5, fr.endTime)).toFixed(1));
      if (!(playheadTime >= fStart + 0.5 && playheadTime <= fEnd - 0.5)) {
        showToast('Frame segments need at least 0.5s on each side to split');
        return;
      }
      const leftFr = { ...fr, startTime: fStart, endTime: playheadTime };
      const rightFrId = createLayerId('frame');
      const rightFr = { ...fr, id: rightFrId, startTime: playheadTime, endTime: fEnd };
      setEditorState((prev) => {
        const list = prev.frameSegments || [];
        const idx = list.findIndex((item) => item.id === fr.id);
        if (idx === -1) return prev;
        const next = [...list];
        next.splice(idx, 1, leftFr, rightFr);
        return { ...prev, frameSegments: next };
      });
      setSelectedOverlayId(null);
      setSelectedLayer({ kind: 'frame', id: rightFrId });
      triggerHaptic(15);
      showToast(`Split "${fr.frame.name}" at ${formatTime(playheadTime)}`);
      return;
    }

    if (target.kind === 'text') {
      const txt = target.item;
      const tStart = Number(Math.max(0, txt.startTime ?? 0).toFixed(1));
      const tEnd = Number(Math.min(totalDuration, txt.endTime ?? totalDuration).toFixed(1));
      if (!(playheadTime > tStart + 0.2 && playheadTime < tEnd - 0.2)) {
        showToast('Move playhead inside the selected item to cut');
        return;
      }
      const leftTxt = { ...txt, startTime: tStart, endTime: playheadTime };
      const rightTxtId = createLayerId('text');
      const rightTxt = { ...txt, id: rightTxtId, startTime: playheadTime, endTime: tEnd };
      setEditorState((prev) => {
        const idx = prev.texts.findIndex((t) => t.id === txt.id);
        if (idx === -1) return prev;
        const nextTexts = [...prev.texts];
        nextTexts.splice(idx, 1, leftTxt, rightTxt);
        return { ...prev, texts: nextTexts };
      });
      setSelectedOverlayId(rightTxtId);
      setSelectedLayer({ kind: 'text', id: rightTxtId });
      triggerHaptic(15);
      showToast(`Split text at ${formatTime(playheadTime)}`);
      return;
    }

    if (target.kind === 'sticker') {
      const stk = target.item;
      const sStart = Number(Math.max(0, stk.startTime ?? 0).toFixed(1));
      const sEnd = Number(Math.min(totalDuration, stk.endTime ?? totalDuration).toFixed(1));
      if (!(playheadTime > sStart + 0.2 && playheadTime < sEnd - 0.2)) {
        showToast('Move playhead inside the selected item to cut');
        return;
      }
      const leftStk = { ...stk, startTime: sStart, endTime: playheadTime };
      const rightStkId = createLayerId('sticker');
      const rightStk = { ...stk, id: rightStkId, startTime: playheadTime, endTime: sEnd };
      setEditorState((prev) => {
        const idx = prev.stickers.findIndex((s) => s.id === stk.id);
        if (idx === -1) return prev;
        const nextStickers = [...prev.stickers];
        nextStickers.splice(idx, 1, leftStk, rightStk);
        return { ...prev, stickers: nextStickers };
      });
      setSelectedOverlayId(rightStkId);
      setSelectedLayer({ kind: 'sticker', id: rightStkId });
      triggerHaptic(15);
      showToast(`Split sticker at ${formatTime(playheadTime)}`);
      return;
    }

    if (target.kind === 'pip') {
      const pipItem = target.item;
      const pStart = Number(Math.max(0, pipItem.startTime ?? 0).toFixed(1));
      const pEnd = Number(Math.min(totalDuration, pipItem.endTime ?? totalDuration).toFixed(1));
      if (!(playheadTime > pStart + 0.2 && playheadTime < pEnd - 0.2)) {
        showToast('Move playhead inside the selected item to cut');
        return;
      }
      const leftPip = { ...pipItem, startTime: pStart, endTime: playheadTime };
      const rightPipId = createLayerId('pip');
      const rightPip = { ...pipItem, id: rightPipId, startTime: playheadTime, endTime: pEnd };
      setEditorState((prev) => {
        const prevPips = Array.isArray(prev.pips) ? prev.pips : prev.pip ? [prev.pip] : [];
        const idx = prevPips.findIndex((p) => p.id === pipItem.id);
        const nextPips = [...prevPips];
        if (idx === -1) nextPips.push(leftPip, rightPip);
        else nextPips.splice(idx, 1, leftPip, rightPip);
        return { ...prev, pips: nextPips, pip: nextPips[0] || null };
      });
      setSelectedOverlayId(rightPipId);
      setSelectedLayer({ kind: 'pip', id: rightPipId });
      triggerHaptic(15);
      showToast(`Split PIP at ${formatTime(playheadTime)}`);
      return;
    }

    if (target.kind === 'blur') {
      const bl = target.item;
      const bStart = Number(Math.max(0, bl.startTime ?? 0).toFixed(1));
      const bEnd = Number(Math.min(totalDuration, bl.endTime ?? totalDuration).toFixed(1));
      if (!(playheadTime > bStart + 0.2 && playheadTime < bEnd - 0.2)) {
        showToast('Move playhead inside the blur bar to split');
        return;
      }
      const leftBlur = { ...bl, startTime: bStart, endTime: playheadTime };
      const rightBlurId = createLayerId('blur');
      const rightBlur = { ...bl, id: rightBlurId, startTime: playheadTime, endTime: bEnd };
      setEditorState((prev) => {
        const prevBlurs = Array.isArray(prev.blurSegments) ? prev.blurSegments : [];
        const idx = prevBlurs.findIndex((b) => b.id === bl.id);
        const nextBlurs = [...prevBlurs];
        if (idx === -1) nextBlurs.push(leftBlur, rightBlur);
        else nextBlurs.splice(idx, 1, leftBlur, rightBlur);
        return { ...prev, blurSegments: nextBlurs };
      });
      setSelectedOverlayId(rightBlurId);
      setSelectedLayer({ kind: 'blur', id: rightBlurId });
      triggerHaptic(15);
      showToast(`Split Blur at ${formatTime(playheadTime)}`);
      return;
    }

    // Video / Photo Clip Split (automatically targets clip under playhead if selected clip is elsewhere)
    let targetClip = target.item;
    const findClipMetrics = (clipObj: MediaClip) => {
      let startOffset = 0;
      for (const c of editorState.clips) {
        if (c.id === clipObj.id) break;
        startOffset += Math.max(0.5, c.trimEnd - c.trimStart);
      }
      const len = Math.max(0.5, clipObj.trimEnd - clipObj.trimStart);
      const rel = Number((playheadTime - startOffset).toFixed(1));
      return { startOffset, len, rel };
    };

    let metrics = findClipMetrics(targetClip);
    if (!(metrics.rel > 0.2 && metrics.rel < metrics.len - 0.2) && activeClipInfo.clip) {
      const activeMetrics = findClipMetrics(activeClipInfo.clip);
      if (activeMetrics.rel > 0.2 && activeMetrics.rel < activeMetrics.len - 0.2) {
        targetClip = activeClipInfo.clip;
        metrics = activeMetrics;
      }
    }

    if (!(metrics.rel > 0.2 && metrics.rel < metrics.len - 0.2)) {
      showToast('Move playhead inside the clip to cut');
      return;
    }

    const splitPoint = Number((targetClip.trimStart + metrics.rel).toFixed(1));
    const baseClipTitle = targetClip.title.replace(/\s*\(\d+\)$/, '');
    const leftClip: MediaClip = { ...targetClip, trimEnd: splitPoint };
    const rightId = createLayerId('clip');
    const rightClip: MediaClip = {
      ...targetClip,
      id: rightId,
      title: `${baseClipTitle} (${editorState.clips.length + 1})`,
      trimStart: splitPoint,
      trimEnd: targetClip.trimEnd,
    };

    setEditorState((prev) => {
      const idx = prev.clips.findIndex((c) => c.id === targetClip.id);
      if (idx === -1) return prev;
      const nextClips = [...prev.clips];
      nextClips.splice(idx, 1, leftClip, rightClip);
      return { ...prev, clips: nextClips };
    });
    setSelectedLayer(null);
    setSelectedOverlayId(null);
    setSelectedClipId(rightId);
    triggerHaptic(15);
    showToast(`Split "${targetClip.title}" at ${formatTime(playheadTime)}`);
  };

  const handleSplitClip = handleSplitSelectedAtPlayhead;

  const rippleRemoveFromTrack = <T extends { id: string; startTime?: number; endTime?: number }>(
    list: T[],
    deletedId: string,
    minSpan: number,
    fallbackEnd: number,
    doRipple: boolean
  ): {
    nextList: T[];
    closedGap: boolean;
    nextFocusId: string | null;
    seamTime: number | null;
  } => {
    const targetItem = list.find((x) => x.id === deletedId);
    const remaining = list.filter((x) => x.id !== deletedId);
    if (!targetItem) {
      return { nextList: remaining, closedGap: false, nextFocusId: remaining[0]?.id || null, seamTime: null };
    }
    const delStart = Number(Math.max(0, targetItem.startTime ?? 0).toFixed(1));
    const delEnd = Number(Math.max(delStart + minSpan, targetItem.endTime ?? fallbackEnd).toFixed(1));
    if (!doRipple) {
      const nearest = remaining.find((x) => (x.startTime ?? 0) >= delStart) || remaining[remaining.length - 1] || null;
      return { nextList: remaining, closedGap: false, nextFocusId: nearest?.id || null, seamTime: null };
    }

    const leftCandidates = remaining.filter((x) => (x.endTime ?? fallbackEnd) <= delStart + 0.15);
    const leftEnd =
      leftCandidates.length > 0
        ? Math.max(...leftCandidates.map((x) => Number((x.endTime ?? 0).toFixed(1))))
        : null;

    const rightItems = remaining.filter((x) => (x.startTime ?? 0) >= delEnd - 0.15);
    if (rightItems.length === 0) {
      const prevBest = leftCandidates.sort((a, b) => (b.endTime ?? 0) - (a.endTime ?? 0))[0] || null;
      return {
        nextList: remaining,
        closedGap: false,
        nextFocusId: prevBest?.id || remaining[0]?.id || null,
        seamTime: leftEnd ?? delStart,
      };
    }

    const minRightStart = Math.min(...rightItems.map((x) => Number((x.startTime ?? 0).toFixed(1))));
    const anchorLeft = leftEnd ?? 0;
    const shiftAmount =
      delStart - anchorLeft <= 0.25
        ? Math.max(0, minRightStart - anchorLeft)
        : Math.max(0, delEnd - delStart);

    const shifted = remaining.map((item) => {
      const s0 = Number((item.startTime ?? 0).toFixed(1));
      const e0 = Number(Math.max(s0 + minSpan, item.endTime ?? fallbackEnd).toFixed(1));
      if (s0 < delEnd - 0.15) return item;
      const nextStart = Number(Math.max(0, s0 - shiftAmount).toFixed(1));
      const nextEnd = Number(Math.max(nextStart + minSpan, e0 - shiftAmount).toFixed(1));
      return { ...item, startTime: nextStart, endTime: nextEnd };
    });

    const earliestRightId = rightItems.sort((a, b) => (a.startTime ?? 0) - (b.startTime ?? 0))[0]?.id || null;
    return {
      nextList: shifted,
      closedGap: shiftAmount > 0.05,
      nextFocusId: earliestRightId || shifted[0]?.id || null,
      seamTime: Number(Math.max(0, leftEnd ?? delStart).toFixed(1)),
    };
  };

  const handleDeleteSelectedPart = () => {
    const target = resolveActiveCutTarget();
    if (!target) return;

    if (target.kind === 'audio') {
      const seg = target.item;
      const baseSegs = Array.isArray(editorState.audioSegments)
        ? editorState.audioSegments
        : editorState.audioTrack
        ? [seg]
        : [];
      const res = rippleRemoveFromTrack(baseSegs, seg.id, 0.2, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        audioSegments: res.nextList,
        audioTrack: res.nextList[0]?.track || null,
        audioTrimStart: res.nextList[0]?.startTime ?? 0,
        audioTrimEnd: res.nextList[0]?.endTime ?? 0,
      }));
      setSelectedOverlayId(null);
      setSelectedLayer(res.nextFocusId ? { kind: 'audio', id: res.nextFocusId } : null);
      if (res.closedGap && res.seamTime !== null) {
        setCurrentTime(res.seamTime);
      }
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted song part & closed gap' : 'Deleted selected song part');
      return;
    }

    if (target.kind === 'effect') {
      const id = target.item.id;
      const res = rippleRemoveFromTrack(editorState.effectSegments || [], id, 0.5, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        effectSegments: res.nextList,
      }));
      setSelectedLayer(res.nextFocusId ? { kind: 'effect', id: res.nextFocusId } : null);
      if (res.closedGap && res.seamTime !== null) setCurrentTime(res.seamTime);
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted effect & closed gap' : 'Deleted effect segment');
      return;
    }

    if (target.kind === 'frame') {
      const id = target.item.id;
      const res = rippleRemoveFromTrack(editorState.frameSegments || [], id, 0.5, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        frameSegments: res.nextList,
      }));
      setSelectedLayer(res.nextFocusId ? { kind: 'frame', id: res.nextFocusId } : null);
      if (res.closedGap && res.seamTime !== null) setCurrentTime(res.seamTime);
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted frame & closed gap' : 'Deleted frame layer');
      return;
    }

    if (target.kind === 'text') {
      const id = target.item.id;
      const res = rippleRemoveFromTrack(editorState.texts, id, 0.2, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        texts: res.nextList,
      }));
      setSelectedOverlayId(res.nextFocusId);
      setSelectedLayer(res.nextFocusId ? { kind: 'text', id: res.nextFocusId } : null);
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted text & closed gap' : 'Deleted selected text part');
      return;
    }

    if (target.kind === 'sticker') {
      const id = target.item.id;
      const res = rippleRemoveFromTrack(editorState.stickers, id, 0.2, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        stickers: res.nextList,
      }));
      setSelectedOverlayId(res.nextFocusId);
      setSelectedLayer(res.nextFocusId ? { kind: 'sticker', id: res.nextFocusId } : null);
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted sticker & closed gap' : 'Deleted selected sticker part');
      return;
    }

    if (target.kind === 'pip') {
      const id = target.item.id;
      const prevPips = Array.isArray(editorState.pips)
        ? editorState.pips
        : editorState.pip
        ? [editorState.pip]
        : [];
      const res = rippleRemoveFromTrack(prevPips, id, 0.2, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        pips: res.nextList,
        pip: res.nextList[0] || null,
      }));
      setSelectedOverlayId(res.nextFocusId);
      setSelectedLayer(res.nextFocusId ? { kind: 'pip', id: res.nextFocusId } : null);
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted PIP & closed gap' : 'Deleted PIP layer');
      return;
    }

    if (target.kind === 'blur') {
      const id = target.item.id;
      const res = rippleRemoveFromTrack(editorState.blurSegments || [], id, 0.2, totalDuration, rippleDelete);
      setEditorState((prev) => ({
        ...prev,
        blurSegments: res.nextList,
      }));
      setSelectedOverlayId(res.nextFocusId);
      setSelectedLayer(res.nextFocusId ? { kind: 'blur', id: res.nextFocusId } : null);
      triggerHaptic(15);
      showToast(res.closedGap ? 'Deleted blur & closed gap' : 'Deleted blur layer');
      return;
    }

    if (editorState.clips.length <= 1) {
      showToast('Keep at least 1 clip in timeline');
      return;
    }
    const clipId = target.item.id;
    let deletedClipOffset = 0;
    const delIdx = editorState.clips.findIndex((c) => c.id === clipId);
    for (let i = 0; i < delIdx; i += 1) {
      const c = editorState.clips[i];
      deletedClipOffset += Math.max(0.5, c.trimEnd - c.trimStart);
    }
    const remaining = editorState.clips.filter((c) => c.id !== clipId);
    const nextTotal = remaining.reduce((sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart), 0);
    setEditorState((prev) => ({
      ...prev,
      clips: prev.clips.filter((c) => c.id !== clipId),
    }));
    setSelectedLayer(null);
    const nextFocusClip = remaining[Math.min(Math.max(0, delIdx), remaining.length - 1)] || remaining[0];
    if (nextFocusClip) setSelectedClipId(nextFocusClip.id);
    setCurrentTime(Number(Math.min(deletedClipOffset, Math.max(0, nextTotal - 0.1)).toFixed(1)));
    triggerHaptic(15);
    showToast('Deleted clip & closed gap');
  };

  const handleTrimSelectedSide = (side: 'left' | 'right') => {
    const target = resolveActiveCutTarget();
    if (!target) return;

    if (target.kind === 'clip') {
      const clip = target.item;
      let clipStartOffset = 0;
      for (const c of editorState.clips) {
        if (c.id === clip.id) break;
        clipStartOffset += Math.max(0.5, c.trimEnd - c.trimStart);
      }
      const clipLen = Math.max(0.5, clip.trimEnd - clip.trimStart);
      const rel = currentTime - clipStartOffset;
      if (side === 'left') {
        if (rel < 0.2 || rel > clipLen - 0.3) {
          showToast('Move playhead inside clip to Trim Left');
          return;
        }
        const nextTrimStart = Number(Math.min(clip.trimEnd - 0.3, clip.trimStart + rel).toFixed(1));
        setEditorState((p) => ({
          ...p,
          clips: p.clips.map((c) => (c.id === clip.id ? { ...c, trimStart: nextTrimStart } : c)),
        }));
        triggerHaptic(15);
        showToast(`Trimmed left to ${formatTime(nextTrimStart)}`);
      } else {
        if (rel < 0.3 || rel > clipLen - 0.1) {
          showToast('Move playhead inside clip to Trim Right');
          return;
        }
        const nextTrimEnd = Number(Math.max(clip.trimStart + 0.3, clip.trimStart + rel).toFixed(1));
        setEditorState((p) => ({
          ...p,
          clips: p.clips.map((c) => (c.id === clip.id ? { ...c, trimEnd: nextTrimEnd } : c)),
        }));
        triggerHaptic(15);
        showToast(`Trimmed right to ${formatTime(nextTrimEnd)}`);
      }
      return;
    }

    const item = target.item;
    const minLen = target.kind === 'effect' || target.kind === 'frame' ? 0.5 : 0.2;
    const s0 = item.startTime ?? 0;
    const e0 = item.endTime ?? totalDuration;
    if (side === 'left') {
      if (currentTime <= s0 + 0.1 || currentTime >= e0 - minLen) {
        showToast('Move playhead inside selected bar to Trim Left');
        return;
      }
      const nextStart = Number(Math.min(e0 - minLen, currentTime).toFixed(1));
      updateLayerTiming(target.kind, item.id, nextStart, e0);
      triggerHaptic(15);
      showToast(`Trimmed start to ${formatTime(nextStart)}`);
    } else {
      if (currentTime <= s0 + minLen || currentTime >= e0 - 0.1) {
        showToast('Move playhead inside selected bar to Trim Right');
        return;
      }
      const nextEnd = Number(Math.max(s0 + minLen, currentTime).toFixed(1));
      updateLayerTiming(target.kind, item.id, s0, nextEnd);
      triggerHaptic(15);
      showToast(`Trimmed end to ${formatTime(nextEnd)}`);
    }
  };

  const handleCutMiddle = () => {
    const target = resolveActiveCutTarget();
    if (target && target.kind !== 'clip') {
      const item = target.item;
      const minSide = target.kind === 'effect' || target.kind === 'frame' ? 0.5 : 0.3;
      const s0 = Number(Math.max(0, item.startTime ?? 0).toFixed(1));
      const e0 = Number(Math.max(s0 + minSide * 2 + 0.4, item.endTime ?? totalDuration).toFixed(1));
      const segLen = e0 - s0;
      if (segLen < minSide * 2 + 0.4) {
        showToast('Segment too short to cut middle');
        return;
      }
      const safeStart = Math.max(minSide, Math.min(segLen - minSide - 0.4, cutMidStart));
      const safeEnd = Math.max(safeStart + 0.4, Math.min(segLen - minSide, cutMidEnd));
      const cutAbsStart = Number((s0 + safeStart).toFixed(1));
      const cutAbsEnd = Number((s0 + safeEnd).toFixed(1));
      const gapDur = Number((cutAbsEnd - cutAbsStart).toFixed(1));
      const rightShift = rippleDelete ? gapDur : 0;

      if (target.kind === 'audio') {
        const seg = target.item;
        const leftPart = { ...seg, startTime: s0, endTime: cutAbsStart };
        const rightId = createLayerId('music');
        const rightPart = {
          ...seg,
          id: rightId,
          startTime: Number((cutAbsEnd - rightShift).toFixed(1)),
          endTime: Number((e0 - rightShift).toFixed(1)),
          sourceStart: Number(((seg.sourceStart || 0) + safeEnd).toFixed(2)),
        };
        setEditorState((prev) => {
          const base = Array.isArray(prev.audioSegments) ? prev.audioSegments : [seg];
          const idx = base.findIndex((x) => x.id === seg.id);
          const next = [...base];
          if (idx === -1) next.push(leftPart, rightPart);
          else next.splice(idx, 1, leftPart, rightPart);
          return { ...prev, audioSegments: next };
        });
        setSelectedLayer({ kind: 'audio', id: rightId });
        setCurrentTime(cutAbsStart);
        triggerHaptic(15);
        showToast(
          rippleDelete
            ? `Cut middle & closed ${gapDur.toFixed(1)}s gap`
            : `Cut middle (${formatTime(cutAbsStart)}–${formatTime(cutAbsEnd)})`
        );
        return;
      }

      const splitLayerArray = <T extends { id: string; startTime?: number; endTime?: number }>(
        arr: T[],
        prefix: 'effect' | 'frame' | 'text' | 'sticker' | 'pip' | 'blur'
      ): { nextArr: T[]; rightId: string } => {
        const rightId = createLayerId(prefix);
        const idx = arr.findIndex((x) => x.id === item.id);
        if (idx === -1) return { nextArr: arr, rightId };
        const orig = arr[idx];
        const leftPart = { ...orig, startTime: s0, endTime: cutAbsStart };
        const rightPart = {
          ...orig,
          id: rightId,
          startTime: Number((cutAbsEnd - rightShift).toFixed(1)),
          endTime: Number((e0 - rightShift).toFixed(1)),
        };
        const nextArr = [...arr];
        nextArr.splice(idx, 1, leftPart, rightPart);
        return { nextArr, rightId };
      };

      if (target.kind === 'effect') {
        const { nextArr, rightId } = splitLayerArray(editorState.effectSegments || [], 'effect');
        setEditorState((p) => ({ ...p, effectSegments: nextArr }));
        setSelectedLayer({ kind: 'effect', id: rightId });
      } else if (target.kind === 'frame') {
        const { nextArr, rightId } = splitLayerArray(editorState.frameSegments || [], 'frame');
        setEditorState((p) => ({ ...p, frameSegments: nextArr }));
        setSelectedLayer({ kind: 'frame', id: rightId });
      } else if (target.kind === 'text') {
        const { nextArr, rightId } = splitLayerArray(editorState.texts, 'text');
        setEditorState((p) => ({ ...p, texts: nextArr }));
        setSelectedOverlayId(rightId);
        setSelectedLayer({ kind: 'text', id: rightId });
      } else if (target.kind === 'sticker') {
        const { nextArr, rightId } = splitLayerArray(editorState.stickers, 'sticker');
        setEditorState((p) => ({ ...p, stickers: nextArr }));
        setSelectedOverlayId(rightId);
        setSelectedLayer({ kind: 'sticker', id: rightId });
      } else if (target.kind === 'pip') {
        const prevPips = Array.isArray(editorState.pips)
          ? editorState.pips
          : editorState.pip
          ? [editorState.pip]
          : [];
        const { nextArr, rightId } = splitLayerArray(prevPips, 'pip');
        setEditorState((p) => ({ ...p, pips: nextArr, pip: nextArr[0] || null }));
        setSelectedOverlayId(rightId);
        setSelectedLayer({ kind: 'pip', id: rightId });
      } else if (target.kind === 'blur') {
        const { nextArr, rightId } = splitLayerArray(editorState.blurSegments || [], 'blur');
        setEditorState((p) => ({ ...p, blurSegments: nextArr }));
        setSelectedOverlayId(rightId);
        setSelectedLayer({ kind: 'blur', id: rightId });
      }
      setCurrentTime(cutAbsStart);
      triggerHaptic(15);
      showToast(
        rippleDelete
          ? `Cut middle & closed ${gapDur.toFixed(1)}s gap`
          : `Cut middle (${formatTime(cutAbsStart)}–${formatTime(cutAbsEnd)})`
      );
      return;
    }

    if (!selectedClip) return;
    const clipLen = Math.max(0.5, selectedClip.trimEnd - selectedClip.trimStart);
    if (clipLen < 1.8) {
      showToast('Clip needs at least 1.8s to cut middle');
      return;
    }
    const safeStart = Math.max(0.4, Math.min(clipLen - 0.8, cutMidStart));
    const safeEnd = Math.max(safeStart + 0.4, Math.min(clipLen - 0.4, cutMidEnd));
    const absStart = Number((selectedClip.trimStart + safeStart).toFixed(1));
    const absEnd = Number((selectedClip.trimStart + safeEnd).toFixed(1));
    const baseClipTitle = selectedClip.title.replace(/\s*\(\d+\)$/, '');

    const leftPart: MediaClip = { ...selectedClip, trimEnd: absStart };
    const rightId = `${selectedClip.id}-cut-${Date.now()}`;
    const rightPart: MediaClip = {
      ...selectedClip,
      id: rightId,
      title: `${baseClipTitle} (${editorState.clips.length + 1})`,
      trimStart: absEnd,
      trimEnd: selectedClip.trimEnd,
    };

    setEditorState((prev) => {
      const idx = prev.clips.findIndex((c) => c.id === selectedClip.id);
      if (idx === -1) return prev;
      const nextClips = [...prev.clips];
      nextClips.splice(idx, 1, leftPart, rightPart);
      return { ...prev, clips: nextClips };
    });
    setSelectedClipId(rightId);
    triggerHaptic(15);
    showToast(`Removed middle (${formatTime(absStart)}–${formatTime(absEnd)})`);
  };

  const handleRotateClip = () => {
    if (!selectedClip) return;
    setEditorState((prev) => ({
      ...prev,
      clips: prev.clips.map((c) =>
        c.id === selectedClip.id ? { ...c, rotation: ((c.rotation || 0) + 90) % 360 } : c
      ),
    }));
  };

  const handleFlipClip = (axis: 'h' | 'v') => {
    if (!selectedClip) return;
    setEditorState((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => {
        if (c.id !== selectedClip.id) return c;
        return axis === 'h' ? { ...c, flipH: !c.flipH } : { ...c, flipV: !c.flipV };
      }),
    }));
  };

  const deleteClip = (clipId: string) => {
    if (editorState.clips.length <= 1) return;
    let deletedOffset = 0;
    const delIdx = editorState.clips.findIndex((c) => c.id === clipId);
    for (let i = 0; i < delIdx; i += 1) {
      const c = editorState.clips[i];
      deletedOffset += Math.max(0.5, c.trimEnd - c.trimStart);
    }
    const remaining = editorState.clips.filter((c) => c.id !== clipId);
    const nextTotal = remaining.reduce((sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart), 0);
    setEditorState((prev) => ({
      ...prev,
      clips: prev.clips.filter((c) => c.id !== clipId),
    }));
    const focusClip = remaining[Math.min(Math.max(0, delIdx), remaining.length - 1)] || remaining[0];
    if (focusClip) setSelectedClipId(focusClip.id);
    setCurrentTime(Number(Math.min(deletedOffset, Math.max(0, nextTotal - 0.1)).toFixed(1)));
    triggerHaptic(15);
    showToast('Deleted clip & closed gap');
  };

  const handleImmediateExport = async () => {
    if (isExporting) return;
    setIsPlaying(false);
    studioAudio.stop();
    setShowProjectsPage(false);
    setOpenProjectMenuId(null);
    setShowExportModal(true);
    setIsExporting(true);
    setPostPublished(false);
    setExportProgress(4);
    setExportStageLabel('Preparing media & audio tracks...');
    setLastExportResult(null);

    const abortController = new AbortController();
    exportAbortRef.current = abortController;

    const firstClip = editorState.clips[0];
    const firstSpotEffect = effectiveEffectSegments.find((e) => e.effectId && e.effectId !== 'none');
    const exportEffectId = firstSpotEffect?.effectId || resolveActiveEffectId(firstClip?.effectId, editorState.effectId);

    try {
      const stageEl = typeof document !== 'undefined' ? document.getElementById('studioMainPreviewStage') : null;
      const measuredStageW = stageEl && stageEl.clientWidth > 60 ? stageEl.clientWidth : 205;
      const stateWithStageWidth = { ...editorState, _previewStageWidth: measuredStageW } as EditorState;
      const [rendered, serializedState] = await Promise.all([
        renderAndDownloadStudioExport({
          state: stateWithStageWidth,
          skipEditMode,
          totalDuration,
          signal: abortController.signal,
          onProgress: (pct, stageLabel) => {
            setExportProgress(pct);
            setExportStageLabel(stageLabel);
          },
        }),
        serializeEditorStateForStorage(editorState),
      ]);
      if (abortController.signal.aborted) return;

      const nowMs = Date.now();
      const projId = activeProjectId || `proj_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
      const existingProj = savedProjects.find((p) => p.id === projId);
      const textHint = editorState.texts[0]?.text?.trim();
      const trackHint =
        editorState.audioTrack && !skipEditMode ? `Studio · ${editorState.audioTrack.title}` : '';
      const defaultTitle =
        textHint ||
        trackHint ||
        `Studio Edit · ${new Date(nowMs).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
        })}`;

      const projectRecord: SavedStudioProject = {
        id: projId,
        title: defaultTitle.slice(0, 52),
        thumbnail: rendered.thumbnailDataUrl || firstClip?.src || SAMPLE_IMAGES.lake,
        createdAt: existingProj?.createdAt || nowMs,
        updatedAt: nowMs,
        duration: Number(totalDuration.toFixed(1)),
        mediaType: rendered.isVideo ? 'video' : 'photo',
        aspectId: editorState.aspectId,
        clipCount: editorState.clips.length,
        trackTitle:
          editorState.audioTrack && !skipEditMode ? editorState.audioTrack.title : 'Original Audio',
        skipEditMode,
        fileName: rendered.filename,
        editorState: serializedState,
      };

      const nextProjects = await saveStudioProject(projectRecord);
      setActiveProjectId(projId);
      setSavedProjects(nextProjects);
      setLastExportResult({
        downloadUrl: rendered.downloadUrl,
        filename: rendered.filename,
        thumbnailDataUrl: rendered.thumbnailDataUrl,
        isVideo: rendered.isVideo,
      });
      setExportProgress(100);
      setExportStageLabel('Saved to Gallery & My Projects!');
      setIsExporting(false);
      setPostPublished(true);
      triggerHaptic(20);
      showToast('Downloaded to gallery & saved to My Projects');

      const exportPayload: ExportCompletePayload = {
        caption: postCaption.trim() || 'Created with Pro Studio Editor ✨',
        image: rendered.downloadUrl || firstClip?.src || SAMPLE_IMAGES.lake, exportedIsVideo: rendered.isVideo,
        clips: editorState.clips,
        aspectId: editorState.aspectId,
        crop: skipEditMode ? null : firstClip?.crop || null,
        rotation: skipEditMode ? 0 : firstClip?.rotation || 0,
        flipH: skipEditMode ? false : !!firstClip?.flipH,
        flipV: skipEditMode ? false : !!firstClip?.flipV,
        effectId: skipEditMode ? 'none' : exportEffectId,
        effectSegments: skipEditMode ? [] : effectiveEffectSegments,
        frameSegments: skipEditMode ? [] : effectiveFrameSegments,
        blurSegments: skipEditMode ? [] : effectiveBlurSegments,
        filterId: skipEditMode ? 'original' : editorState.filterId,
        stickers: skipEditMode ? [] : editorState.stickers,
        texts: skipEditMode ? [] : editorState.texts,
        pips: skipEditMode ? [] : effectivePips,
        totalDuration,
        skipEditMode,
        trackTitle:
          editorState.audioTrack && !skipEditMode
            ? editorState.audioTrack.title
            : 'Original Audio',
      };
      setPendingExportPayload(exportPayload);
    } catch (err) {
      setIsExporting(false);
      if (err instanceof DOMException && err.name === 'AbortError') {
        setShowExportModal(false);
      const fallbackClip = editorState.clips[0];
      if (fallbackClip && (onExportComplete || onPublishPost)) {
        const fbPayload: ExportCompletePayload = {
          caption: postCaption.trim() || 'Created with Pro Studio Editor ✨',
          image: fallbackClip.src,
          clips: editorState.clips,
          aspectId: editorState.aspectId,
          totalDuration,
          skipEditMode,
          trackTitle: editorState.audioTrack ? editorState.audioTrack.title : 'Original Audio',
        };
        setIsExporting(false);
        setPostPublished(true);
        if (onExportComplete) onExportComplete(fbPayload);
        if (onPublishPost) onPublishPost(fbPayload);
        return;
      }
        setExportStageLabel('Export cancelled');
        showToast('Export cancelled');
      } else {
        setExportStageLabel('Export failed — please try again');
        showToast('Could not complete export — please retry');
      }
    } finally {
      if (exportAbortRef.current === abortController) {
        exportAbortRef.current = null;
      }
    }
  };

  const handleOpenProjectsPage = () => {
    setIsPlaying(false);
    studioAudio.stop();
    setOpenProjectMenuId(null);
    setShowProjectsPage(true);
    setProjectsLoading(true);
    loadStudioProjects()
      .then((list) => {
        setSavedProjects(list);
        setProjectsLoading(false);
      })
      .catch(() => setProjectsLoading(false));
  };

  const handleOpenProjectForEdit = async (project: SavedStudioProject) => {
    const clonedState: EditorState = JSON.parse(JSON.stringify(project.editorState));
    const rehydrated = await rehydrateEditorStateBlobs(clonedState);
    const synced = syncEditorStateLayers(rehydrated.state);
    setIsPlaying(false);
    studioAudio.stop();
    lastSessionUpdatedAtRef.current = Date.now();
    setEditorState(synced);
    setSkipEditMode(Boolean(project.skipEditMode));
    setSelectedClipId(synced.clips[0]?.id || 'clip-1');
    setSelectedOverlayId(null);
    setSelectedLayer(null);
    setActiveTool(null);
    setCurrentTime(0);
    setActiveProjectId(project.id);
    setOpenProjectMenuId(null);
    setShowProjectsPage(false);
    setShowExportModal(false);
    triggerHaptic(15);
    showToast(`Loaded "${project.title}" for editing`);
  };

  const handleConfirmNewProject = async () => {
    setIsPlaying(false);
    studioAudio.stop();
    isRestoringSessionRef.current = true;
    lastSessionUpdatedAtRef.current = 0;
    await clearActiveEditorSession();
    resetEditorToStarter();
    const starter = createInitialEditorState();
    setSelectedClipId(starter.clips[0]?.id || 'clip-1');
    setSelectedOverlayId(null);
    setSelectedLayer(null);
    setActiveTool(null);
    setCurrentTime(0);
    setActiveProjectId(null);
    setShowNewProjectConfirm(false);
    setShowProjectsPage(false);
    setShowExportModal(false);
    window.setTimeout(() => {
      isRestoringSessionRef.current = false;
    }, 40);
    triggerHaptic(15);
    showToast('Started a new project');
  };

  const handleDeleteSavedProject = async (projectId: string) => {
    const updated = await deleteStudioProject(projectId);
    setSavedProjects(updated);
    setOpenProjectMenuId(null);
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
    }
    triggerHaptic(12);
    showToast('Deleted project from My Projects');
  };

  const [naturalMediaRatio, setNaturalMediaRatio] = useState<number | null>(null);
  useEffect(() => {
    const first = editorState?.clips?.[0];
    if (!first?.src) return;
    if (first.type === 'video') {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.src = first.src;
      v.onloadedmetadata = () => {
        if (v.videoWidth && v.videoHeight) {
          setNaturalMediaRatio(v.videoWidth / v.videoHeight);
        }
      };
    } else {
      const img = new Image();
      img.src = first.src;
      img.onload = () => {
        if (img.naturalWidth && img.naturalHeight) {
          setNaturalMediaRatio(img.naturalWidth / img.naturalHeight);
        }
      };
    }
  }, [editorState.clips]);

  useEffect(() => {
    setEditorState((prev) => ({
      ...prev,
      aspectId: initialEditorMode === 'story' ? '9:16' : '4:5',
    }));
  }, [initialEditorMode]);

  const baseAspect = (ASPECT_PRESETS || []).find((a) => a.id === editorState?.aspectId) || (ASPECT_PRESETS || [])[0] || { id: 'original', label: 'Original', ratio: 1, width: 1080, height: 1080 };
  const activeRatio =
    String(editorState?.aspectId || 'original') === 'original' && naturalMediaRatio
      ? naturalMediaRatio
      : baseAspect.ratio;
  const selectedAspect = { ...baseAspect, ratio: activeRatio };
  const activeFilter = COLOR_FILTERS.find((f) => f.id === editorState.filterId) || COLOR_FILTERS[0];
  const activeGradient = CANVAS_GRADIENTS.find((g) => g.id === editorState.canvasGradient) || null;
  const combinedFilter = [
    activeFilter.cssFilter,
    editorState.brightness !== 0 ? `brightness(${(1 + editorState.brightness).toFixed(2)})` : '',
    editorState.contrast !== 0 ? `contrast(${(1 + editorState.contrast * 0.7).toFixed(2)})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const activeSpotEffectSeg = useMemo(() => {
    if (skipEditMode) return null;
    const matches = effectiveEffectSegments.filter(
      (ef) =>
        Boolean(ef.effectId && ef.effectId !== 'none') &&
        currentTime >= ef.startTime &&
        currentTime <= ef.endTime
    );
    if (matches.length === 0) return null;
    return [...matches].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)).pop() || null;
  }, [currentTime, effectiveEffectSegments, skipEditMode]);

  const activeSpotAnimSeg = useMemo(() => {
    if (skipEditMode) return null;
    const matches = effectiveEffectSegments.filter(
      (ef) =>
        Boolean(ef.animationId && ef.animationId !== 'none') &&
        currentTime >= ef.startTime &&
        currentTime <= ef.endTime
    );
    if (matches.length === 0) return null;
    return [...matches].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)).pop() || null;
  }, [currentTime, effectiveEffectSegments, skipEditMode]);

  const activeStageFrameSeg = useMemo(() => {
    if (skipEditMode) return null;
    const matches = effectiveFrameSegments.filter(
      (fr) => currentTime >= fr.startTime && currentTime <= fr.endTime
    );
    if (matches.length === 0) return null;
    return [...matches].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)).pop() || null;
  }, [currentTime, effectiveFrameSegments, skipEditMode]);

  const hasAnyAnimSegment = effectiveEffectSegments.some((e) => Boolean(e.animationId && e.animationId !== 'none'));
  const activeStageAnimId = activeSpotAnimSeg?.animationId
    ? activeSpotAnimSeg.animationId
    : hasAnyAnimSegment
    ? 'none'
    : editorState.animationId;
  const activeStageAnimDuration = activeSpotAnimSeg?.animationDuration ?? editorState.animationDuration;
  const animClass =
    !skipEditMode && activeStageAnimId && activeStageAnimId !== 'none' ? `anim-${activeStageAnimId}` : '';

  const tools: { id: Exclude<ToolId, null>; label: string; icon: React.ReactNode }[] = [
    { id: 'audio', label: 'Music', icon: <Music className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'canvas', label: 'Canvas', icon: <Scan className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'sticker', label: 'Sticker', icon: <Smile className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'text', label: 'Text', icon: <Type className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'effect', label: 'Effect', icon: <Star className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'filter', label: 'Filter', icon: <Blend className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'frames', label: 'Frames', icon: <Frame className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'photos', label: 'Photos', icon: <ImageIcon className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'blur', label: 'Blur', icon: <Droplets className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'pip', label: 'PIP', icon: <Layers className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'split', label: 'Split', icon: <Scissors className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'background', label: 'Background', icon: <Palette className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'animation', label: 'Animation', icon: <Sparkles className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'volume', label: 'Volume', icon: <Volume2 className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'cut', label: 'Cut', icon: <SlidersHorizontal className="w-[21px] h-[21px] stroke-[2] text-white" /> },
    { id: 'crop', label: 'Crop', icon: <Crop className="w-[21px] h-[21px] stroke-[2] text-white" /> },
  ];

  const loadLiveStickers = useCallback(
    async (reset = false, modeOverride?: StickerDrawerMode, queryOverride?: string) => {
      const targetMode = modeOverride ?? stickerDrawerMode;
      if (targetMode === '3d') return;
      if (liveLoadingRef.current && !reset) return;

      const q = (queryOverride ?? (stickerSearch.trim() || stickerPackQuery || 'trending')).trim();
      const nextPos = reset ? '' : livePosRef.current;

      liveLoadingRef.current = true;
      setLiveStickerLoading(true);
      if (reset) {
        livePosRef.current = '';
        setLiveStickers([]);
        setLiveStickerHasMore(true);
        setLiveStickerFallback(false);
        if (stickerGridRef.current) {
          stickerGridRef.current.scrollTop = 0;
        }
      }

      const res = await fetchTenorMedia(targetMode, q, nextPos, 24);
      if (res.offlineFallback) {
        setLiveStickerFallback(true);
        setLiveStickerHasMore(false);
      } else {
        setLiveStickerFallback(false);
        setLiveStickers((prev) => (reset ? res.items : [...prev, ...res.items]));
        livePosRef.current = res.nextPos;
        setLiveStickerHasMore(res.hasMore);
      }

      liveLoadingRef.current = false;
      setLiveStickerLoading(false);
    },
    [stickerDrawerMode, stickerPackQuery, stickerSearch]
  );

  // Debounced live fetch when sticker search, drawer mode, or modal visibility changes
  useEffect(() => {
    if (!showStickerStoreModal || stickerDrawerMode === '3d') return;
    const trimmed = stickerSearch.trim();
    if (trimmed) {
      setStickerSectionLabel(`Results for "${trimmed}"`);
      // Instant synchronous feedback while live stream updates
      setLiveStickers(getMatchingAnimated3DEmojis(trimmed));
    } else {
      const pack = STICKER_BOTTOM_PACKS.find((p) => p.id === activeStickerPackId);
      setStickerSectionLabel(pack ? pack.label : 'Trending');
    }
    const timer = setTimeout(() => {
      loadLiveStickers(true, stickerDrawerMode, trimmed || stickerPackQuery || 'trending');
    }, trimmed ? 220 : 0);
    return () => clearTimeout(timer);
  }, [showStickerStoreModal, stickerDrawerMode, stickerSearch, stickerPackQuery, activeStickerPackId, loadLiveStickers]);

  // IntersectionObserver for unlimited continuous scroll (rootMargin: 200px)
  useEffect(() => {
    if (!showStickerStoreModal || stickerDrawerMode === '3d' || liveStickerFallback) return;
    const rootEl = stickerGridRef.current;
    const sentinelEl = stickerSentinelRef.current;
    if (!rootEl || !sentinelEl || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !liveLoadingRef.current && liveStickerHasMore) {
          loadLiveStickers(false);
        }
      },
      { root: rootEl, rootMargin: '200px' }
    );
    observer.observe(sentinelEl);
    return () => observer.disconnect();
  }, [showStickerStoreModal, stickerDrawerMode, liveStickerHasMore, liveStickerFallback, loadLiveStickers]);

  const filtered3DEmojis = useMemo(() => {
    const q = stickerSearch.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const matched = ANIMATED_3D_EMOJIS.filter((item) => {
      const catOk = stickerCategory === 'all' || item.category === stickerCategory;
      if (!catOk) return false;
      if (tokens.length === 0) return true;
      const hay = `${item.label} ${item.category} ${item.emoji}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
    return matched.length > 0 ? matched : ANIMATED_3D_EMOJIS;
  }, [stickerCategory, stickerSearch]);

  const displayed3DEmojis = useMemo(() => {
    const targetCount = stickerPage * 32;
    const out: Array<{
      keyId: string;
      code: string;
      emoji: string;
      label: string;
      url: string;
    }> = [];
    for (let i = 0; i < targetCount; i += 1) {
      const base = filtered3DEmojis[i % filtered3DEmojis.length];
      out.push({
        keyId: `3d_${base.code}_${i}`,
        code: base.code,
        emoji: base.emoji,
        label: base.label,
        url: base.url,
      });
    }
    return out;
  }, [filtered3DEmojis, stickerPage]);

  const loadMoreStickers = useCallback(() => {
    if (stickerLoadingMore) return;
    setStickerLoadingMore(true);
    setTimeout(() => {
      setStickerPage((p) => p + 1);
      setStickerLoadingMore(false);
    }, 140);
  }, [stickerLoadingMore]);

  const applyDraftCrop = () => {
    if (!selectedClip) return;
    setEditorState((p) => ({
      ...p,
      clips: p.clips.map((c) => (c.id === selectedClip.id ? { ...c, crop: { ...draftCrop } } : c)),
    }));
    setActiveTool(null);
    showToast('Crop applied');
  };

  const resetDraftCrop = () => {
    setDraftCrop({ ...DEFAULT_CROP });
    if (!selectedClip) return;
    setEditorState((p) => ({
      ...p,
      clips: p.clips.map((c) =>
        c.id === selectedClip.id ? { ...c, rotation: 0, flipH: false, flipV: false, crop: { ...DEFAULT_CROP } } : c
      ),
    }));
  };

  const rulerTickStep = getRulerTickStep(effectiveTimelinePps);
  const tickCount = Math.max(3, Math.ceil(totalDuration / rulerTickStep) + 2);
  const ticks = Array.from({ length: tickCount }, (_, i) => i * rulerTickStep);

  return (
    <div className="relative flex flex-col w-full h-full bg-[#F6F7FB] dark:bg-[#0B0D12] text-[#111827] dark:text-zinc-100 overflow-hidden select-none transition-colors">
      {/* Hidden native file inputs for real media/audio/PIP/sticker uploading */}
      <input
        ref={mediaInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={handleMediaFileChange}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept=".mp3,.m4a,.wav,audio/*"
        className="hidden"
        onChange={handleAudioUpload}
      />
      <input
        ref={pipInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handlePipUpload}
      />
      <input
        ref={customStickerInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCustomStickerUpload}
      />

      {/* 1. TOP HEADER BAR — Material 3 Adaptive Studio Header */}
      <header className="h-[54px] shrink-0 px-2.5 sm:px-3 flex items-center justify-between gap-1 bg-[#F8F9FD] dark:bg-[#0E1117] border-b border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] transition-colors">
        <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new Event('socialindia:close-story-composer'));
                    const closeHandler = onClose || onBackHome;
              if (closeHandler) {
                closeHandler();
              } else {
                showToast('Editor ready — tap + to add media from device');
              }
            }}
            aria-label="Close editor"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowTipsModal(true)}
            aria-label="Editor tips"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all shrink-0"
          >
            <HelpCircle className="w-4.5 h-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowNewProjectConfirm(true)}
            aria-label="New project or reset timeline"
            title="New Project / Reset"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleOpenProjectsPage}
            aria-label="My Projects and Drafts"
            className="min-h-[36px] px-2 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] hover:brightness-95 dark:hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-4 h-4 text-[#D91B42] dark:text-[#FF4D6D]" />
            <span className="hidden min-[390px]:inline">Drafts</span>
            {savedProjects.length > 0 && (
              <span className="font-mono tabular-nums text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2]">
                {savedProjects.length}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSkipEditMode((v) => !v);
              setActiveTool(null);
            }}
            className={`min-h-[34px] px-2.5 sm:px-3 rounded-full text-xs font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0 border ${
              skipEditMode
                ? 'bg-[#E2E4FA] dark:bg-[#262D42] border-[#4F46E5] dark:border-[#8B93FF] text-[#1E2450] dark:text-[#DCE1FF]'
                : 'bg-[#E3E7F2] dark:bg-[#222836] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
            }`}
          >
            {skipEditMode ? 'Skipping' : 'Skip Edit'}
          </button>

          <button
            type="button"
            onClick={() => { lockAllEditsInPlace(); handleImmediateExport(); }}
            disabled={isExporting}
            className="min-h-[36px] px-3.5 sm:px-4 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 disabled:opacity-60 text-white text-xs font-bold tracking-wide transition-all whitespace-nowrap shrink-0"
          >
            {isExporting ? `${exportProgress}%` : initialEditorMode === 'story' ? 'Post Story' : 'Post'}
          </button>
        </div>
      </header>

      {/* 2. MAIN MEDIA PREVIEW CANVAS (9:16 Vertical Stage) */}
      <div
        onClick={() => {
          if (!inlineTextSession) {
            setSelectedOverlayId(null);
            setSelectedLayer((prev) => (prev && prev.kind !== 'audio' ? null : prev));
          }
        }}
        className="flex-1 min-h-0 flex items-center justify-center px-4 py-1.5 relative bg-[#111520] dark:bg-[#090B10]"
      >
        <div
          id="studioMainPreviewStage"
          style={{
            background: activeGradient ? activeGradient.css : editorState.canvasBg,
            aspectRatio: initialEditorMode === 'story' ? '9 / 16' : (selectedAspect.id === 'original' ? '4 / 5' : `${selectedAspect.ratio}`),
          }}
          className={`relative ${initialEditorMode === 'story' ? 'h-full' : ''} max-h-full max-w-full rounded-md overflow-hidden border border-zinc-800/80 flex items-center justify-center shadow-2xl transition-all duration-200 ${
            isFullscreen ? 'max-w-[92%]' : ''
          }`}
        >
          {/* Blurred backdrop when aspect ratio creates bars (active in Story 9:16 and Post 4:5 modes) */}
          {(initialEditorMode === 'story' || editorState.canvasBlur) && activeClipInfo.clip && (
            activeClipInfo.clip.type === 'video' ? (
              <video
                src={activeClipInfo.clip.src}
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-65 pointer-events-none"
              />
            ) : (
              <img
                src={activeClipInfo.clip.src}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-65 pointer-events-none"
              />
            )
          )}

          {/* Active Aspect-Ratio & Cropped Framed Viewport */}
          {(() => {
            const clip = activeClipInfo.clip;
            const isCroppingNow = activeTool === 'crop' && !skipEditMode;
            const cropCfg = isCroppingNow ? draftCrop : clip.crop || DEFAULT_CROP;
            const cSafeW = Math.max(0.05, cropCfg.width || 1);
            const cSafeH = Math.max(0.05, cropCfg.height || 1);
            const hasCustomCrop =
              Math.abs((cropCfg.x || 0)) > 0.005 ||
              Math.abs((cropCfg.y || 0)) > 0.005 ||
              Math.abs(cSafeW - 1) > 0.005 ||
              Math.abs(cSafeH - 1) > 0.005;
            const effectiveRatio =
              isCroppingNow || !hasCustomCrop
                ? selectedAspect.ratio
                : (selectedAspect.ratio * cSafeW) / cSafeH;
            const innerWMult = isCroppingNow ? 1 : 1 / cSafeW;
            const innerHMult = isCroppingNow ? 1 : 1 / cSafeH;
            const shiftXPct = isCroppingNow ? 0 : (0.5 - ((cropCfg.x || 0) + cSafeW / 2)) * 100;
            const shiftYPct = isCroppingNow ? 0 : (0.5 - ((cropCfg.y || 0) + cSafeH / 2)) * 100;
            const totalRotDeg = (clip.rotation || 0) + (cropCfg.fineAngle || 0);
            const hasSpotEffects = effectiveEffectSegments.some((ef) => Boolean(ef.effectId && ef.effectId !== 'none'));
            const activeClipEffectId: EffectId = activeSpotEffectSeg?.effectId
              ? activeSpotEffectSeg.effectId
              : hasSpotEffects
              ? 'none'
              : resolveActiveEffectId(clip.effectId, editorState.effectId);
            const activeEffectCss = !skipEditMode ? getEffectCssClass(activeClipEffectId) : '';

            return (
              <div
                style={
                  {
                    aspectRatio: `${effectiveRatio}`,
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: effectiveRatio >= 9 / 16 ? '100%' : 'auto',
                    height: effectiveRatio < 9 / 16 ? '100%' : 'auto',
                    '--clip-anim-dur': `${activeStageAnimDuration}s`,
                  } as React.CSSProperties
                }
                className={`relative isolate overflow-hidden flex items-center justify-center ${activeEffectCss} ${animClass}`}
              >
                <div
                  style={{
                    width: `${innerWMult * 100}%`,
                    height: `${innerHMult * 100}%`,
                    flexShrink: 0,
                    transform: `translate(${shiftXPct}%, ${shiftYPct}%) scale(${cropCfg.zoom || 1}) rotate(${totalRotDeg}deg) scaleX(${
                      clip.flipH ? -1 : 1
                    }) scaleY(${clip.flipV ? -1 : 1})`,
                  }}
                  className="transition-transform duration-100"
                >
                  {clip.type === 'video' ? (
                    <video
                      ref={videoRef}
                      src={clip.src}
                      playsInline
                      preload="metadata"
                      muted={editorState.originalMuted || editorState.originalVolume === 0}
                      onLoadedMetadata={(e) => {
                        const naturalDur = e.currentTarget.duration;
                        if (!Number.isFinite(naturalDur) || naturalDur <= 0.5) return;
                        const roundedDur = Number(naturalDur.toFixed(1));
                        const clipId = clip.id;
                        if (Math.abs((clip.maxDuration || 0) - roundedDur) > 0.3) {
                          setEditorState((prev) => ({
                            ...prev,
                            clips: prev.clips.map((c) => {
                              if (c.id !== clipId) return c;
                              const untouched = c.trimStart === 0 && Math.abs(c.trimEnd - c.duration) < 0.25;
                              return {
                                ...c,
                                duration: roundedDur,
                                maxDuration: roundedDur,
                                trimEnd: untouched ? roundedDur : Math.min(roundedDur, c.trimEnd),
                              };
                            }),
                          }));
                        }
                      }}
                      style={{
                        filter: skipEditMode ? 'none' : combinedFilter,
                      }}
                      className={`w-full h-full ${hasCustomCrop && !isCroppingNow ? 'object-cover' : 'object-contain'}`}
                    />
                  ) : (
                    <img
                      src={clip.src}
                      alt={clip.title}
                      referrerPolicy="no-referrer"
                      style={{
                        filter: skipEditMode ? 'none' : combinedFilter,
                      }}
                      className={`w-full h-full ${hasCustomCrop && !isCroppingNow ? 'object-cover' : 'object-contain'}`}
                    />
                  )}
                </div>

                {/* Live Visual Effects Layer (Spot Effect Timeline Gated) */}
                {!skipEditMode && (
                  <EffectOverlayLayer
                    effectId={activeClipEffectId}
                    mediaSrc={clip.src}
                    currentTime={currentTime}
                  />
                )}

                {/* Manual Freeform 8-Handle Crop Box */}
                {isCroppingNow && (
                  <ManualCropOverlay crop={draftCrop} onChangeCrop={setDraftCrop} />
                )}

                {/* PIP Secondary Media Overlays (Multi-PIP + Opacity + Blend Mode + zIndex) */}
                {!skipEditMode &&
                  !isCroppingNow &&
                  [...effectivePips]
                    .filter(
                      (pipItem) =>
                        currentTime >= (pipItem.startTime ?? 0) &&
                        currentTime <= (pipItem.endTime ?? totalDuration)
                    )
                    .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
                    .map((pipItem) => {
                      const pipOpacity =
                        typeof pipItem.opacity === 'number'
                          ? Math.max(0, Math.min(1, pipItem.opacity))
                          : 1;
                      const pipBlend = pipItem.blendMode || 'normal';
                      const showPipBorder = pipOpacity >= 0.99 && pipBlend === 'normal';
                      return (
                        <DraggableOverlay
                          key={pipItem.id}
                          id={pipItem.id}
                          x={pipItem.x}
                          y={pipItem.y}
                          scale={pipItem.scale}
                          rotation={pipItem.rotation || 0}
                          mixBlendMode={pipBlend}
                          isSelected={selectedOverlayId === pipItem.id}
                          onSelect={handleSelectCanvasOverlay}
                          onTransform={transformOverlay}
                          onScale={scaleOverlay}
                          onDelete={deleteOverlay}
                        >
                          <div
                            style={{
                              opacity: pipOpacity,
                            }}
                            className={`w-[74px] h-[98px] overflow-hidden ${
                              showPipBorder ? 'border-2 border-white shadow-lg' : ''
                            } ${pipItem.rounded ? 'rounded-xl' : 'rounded-sm'}`}
                          >
                            {pipItem.type === 'video' ? (
                              <video
                                src={pipItem.src}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={pipItem.src}
                                alt="Picture in picture"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                        </DraggableOverlay>
                      );
                    })}

                {/* Selective Blur Regions (Square / Round Crop Blur over media & PIP) */}
                {!skipEditMode &&
                  !isCroppingNow &&
                  [...effectiveBlurSegments]
                    .filter(
                      (bl) =>
                        currentTime >= (bl.startTime ?? 0) &&
                        currentTime <= (bl.endTime ?? totalDuration)
                    )
                    .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
                    .map((bl) => {
                      const blurPx = ((bl.intensity ?? 65) / 100) * 28;
                      return (
                        <DraggableOverlay
                          key={bl.id}
                          id={bl.id}
                          x={bl.x}
                          y={bl.y}
                          scale={bl.scale}
                          rotation={bl.rotation || 0}
                          boxWidth={bl.boxWidth || 96}
                          showWidthHandles
                          isSelected={selectedOverlayId === bl.id}
                          onSelect={handleSelectCanvasOverlay}
                          onTransform={transformOverlay}
                          onScale={scaleOverlay}
                          onDelete={deleteOverlay}
                        >
                          <div
                            style={{
                              backdropFilter: `blur(${blurPx.toFixed(1)}px)`,
                              WebkitBackdropFilter: `blur(${blurPx.toFixed(1)}px)`,
                              backgroundColor: 'rgba(255,255,255,0.03)',
                            }}
                            className={`w-full h-[96px] pointer-events-none transition-[border-radius] duration-150 ${
                              bl.shape === 'round' ? 'rounded-full' : 'rounded-md'
                            } ${
                              selectedOverlayId === bl.id
                                ? 'ring-1 ring-sky-300/80'
                                : 'ring-1 ring-white/25'
                            }`}
                          />
                        </DraggableOverlay>
                      );
                    })}

                {/* Live Animated Frame Border Layer (Frame Timeline Gated, above Blur) */}
                {!skipEditMode && activeStageFrameSeg && (
                  <FrameOverlayLayer frame={activeStageFrameSeg.frame} />
                )}

                {/* Draggable Stickers (Emoji + Custom Gallery PNG/Images) */}
                {!skipEditMode &&
                  !isCroppingNow &&
                  [...editorState.stickers]
                    .filter(
                      (stk) =>
                        currentTime >= (stk.startTime ?? 0) &&
                        currentTime <= (stk.endTime ?? totalDuration)
                    )
                    .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
                    .map((stk) => (
                      <DraggableOverlay
                        key={stk.id}
                        id={stk.id}
                        x={stk.x}
                        y={stk.y}
                        scale={stk.scale}
                        rotation={stk.rotation || 0}
                        isSelected={selectedOverlayId === stk.id}
                        onSelect={handleSelectCanvasOverlay}
                        onTransform={transformOverlay}
                        onScale={scaleOverlay}
                        onDelete={deleteOverlay}
                      >
                        {stk.imageUri ? (
                          <img
                            src={stk.imageUri}
                            alt={stk.label || 'GIF Sticker'}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-20 h-20 object-contain rounded-md pointer-events-none sticker-3d-glyph"
                          />
                        ) : (
                          <span
                            className="text-4xl leading-none block sticker-3d-glyph select-none"
                            style={{
                              filter:
                                stk.effect3d === 'neon'
                                  ? 'drop-shadow(0 5px 8px rgba(236,72,153,0.75))'
                                  : stk.effect3d === 'gold'
                                  ? 'drop-shadow(0 5px 8px rgba(245,158,11,0.75))'
                                  : stk.effect3d === 'holo'
                                  ? 'drop-shadow(0 5px 8px rgba(34,211,238,0.75))'
                                  : stk.effect3d === 'pop'
                                  ? 'drop-shadow(0 6px 6px rgba(139,92,246,0.65))'
                                  : stk.effect3d === 'retro'
                                  ? 'drop-shadow(3px 5px 0px rgba(168,85,247,0.75))'
                                  : 'drop-shadow(0 6px 7px rgba(0,0,0,0.55))',
                            }}
                          >
                            {stk.emoji}
                          </span>
                        )}
                      </DraggableOverlay>
                    ))}

                {/* Draggable Text Overlays (with inline side width handles & live edit reopening) */}
                {!skipEditMode &&
                  !isCroppingNow &&
                  (() => {
                    const renderedTexts = inlineTextSession
                      ? inlineTextSession.isNew
                        ? [...editorState.texts, inlineTextSession.draft]
                        : editorState.texts.map((t) =>
                            t.id === inlineTextSession.id ? inlineTextSession.draft : t
                          )
                      : editorState.texts;
                    return [...renderedTexts]
                      .filter(
                        (txt) =>
                          (inlineTextSession && inlineTextSession.id === txt.id) ||
                          (currentTime >= (txt.startTime ?? 0) &&
                            currentTime <= (txt.endTime ?? totalDuration))
                      )
                      .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
                      .map((txt) => {
                        const isEditingThis = Boolean(
                          inlineTextSession && inlineTextSession.id === txt.id
                        );
                        return (
                          <DraggableOverlay
                            key={txt.id}
                            id={txt.id}
                            x={txt.x}
                            y={txt.y}
                            scale={txt.scale}
                            rotation={txt.rotation || 0}
                            boxWidth={txt.boxWidth || 196}
                            isTextBox
                            isSelected={selectedOverlayId === txt.id}
                            onSelect={handleSelectCanvasOverlay}
                            onTapEdit={(tid) => openInlineTextEditor(tid)}
                            onTransform={transformOverlay}
                            onScale={scaleOverlay}
                            onDelete={deleteOverlay}
                          >
                            <AnimatedWebText txt={txt} isEditing={isEditingThis} />
                          </DraggableOverlay>
                        );
                      });
                  })()}
              </div>
            );
          })()}

          {skipEditMode && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/75 px-3 py-1 rounded-md text-[11px] font-semibold text-white whitespace-nowrap">
              Original Media · Direct Post Mode
            </div>
          )}
        </div>
      </div>

      {/* PLAYBACK CONTROLS (Below Canvas) */}
      {!inlineTextSession && (
        <div className="h-[44px] shrink-0 px-3 flex items-center justify-between bg-[#F1F3FA]/95 dark:bg-[#141821]/95 backdrop-blur-md border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 transition-colors">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={undoStackCount === 0}
              aria-label="Undo"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 disabled:opacity-30 transition-all"
            >
              <Undo2 className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={redoStackCount === 0}
              aria-label="Redo"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 disabled:opacity-30 transition-all"
            >
              <Redo2 className="w-[18px] h-[18px]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current" />
            ) : (
              <Play className="w-5 h-5 fill-current" />
            )}
          </button>

          <div className="w-auto min-w-[88px] flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                lockAllEditsInPlace();
                showToast('All edits locked & fixed ✓');
              }}
              className="min-h-[32px] px-3 rounded-full bg-[#10B981] hover:bg-[#059669] active:scale-95 text-white text-xs font-bold shadow-sm transition-all whitespace-nowrap"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              aria-label={isFullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
            >
              {isFullscreen ? <Minimize2 className="w-[18px] h-[18px]" /> : <Maximize2 className="w-[18px] h-[18px]" />}
            </button>
          </div>
        </div>
      )}

      {/* 3. MULTI-TRACK LAYER TIMELINE (Base Filmstrip + Dynamic Music, Text, Sticker & PIP Tracks) */}
      {!isFullscreen && !inlineTextSession && (() => {
        const activeLayerCount =
          effectiveAudioSegments.length +
          effectiveEffectSegments.length +
          effectiveFrameSegments.length +
          effectiveBlurSegments.length +
          editorState.texts.length +
          editorState.stickers.length +
          effectivePips.length;

        const activeAudioSeg =
          selectedLayer?.kind === 'audio' && effectiveAudioSegments.length > 0
            ? effectiveAudioSegments.find((s) => s.id === selectedLayer.id) || null
            : null;
        const activeAudioSel = activeAudioSeg ? activeAudioSeg.track : null;
        const activeEffectSel =
          selectedLayer?.kind === 'effect'
            ? effectiveEffectSegments.find((e) => e.id === selectedLayer.id) || null
            : null;
        const activeFrameSel =
          selectedLayer?.kind === 'frame'
            ? effectiveFrameSegments.find((f) => f.id === selectedLayer.id) || null
            : null;
        const activeTextSel =
          selectedLayer?.kind === 'text'
            ? editorState.texts.find((t) => t.id === selectedLayer.id) || null
            : null;
        const activeStickerSel =
          selectedLayer?.kind === 'sticker'
            ? editorState.stickers.find((s) => s.id === selectedLayer.id) || null
            : null;
        const activePipSel =
          selectedLayer?.kind === 'pip'
            ? effectivePips.find((p) => p.id === selectedLayer.id) || null
            : null;
        const activeBlurSel =
          selectedLayer?.kind === 'blur'
            ? effectiveBlurSegments.find((b) => b.id === selectedLayer.id) || null
            : null;

        const activeLayerKind = activeAudioSeg
          ? ('audio' as const)
          : activeEffectSel
          ? ('effect' as const)
          : activeFrameSel
          ? ('frame' as const)
          : activeTextSel
          ? ('text' as const)
          : activeStickerSel
          ? ('sticker' as const)
          : activePipSel
          ? ('pip' as const)
          : activeBlurSel
          ? ('blur' as const)
          : null;
        const activeLayerId = activeAudioSeg
          ? activeAudioSeg.id
          : activeEffectSel
          ? activeEffectSel.id
          : activeFrameSel
          ? activeFrameSel.id
          : activeTextSel
          ? activeTextSel.id
          : activeStickerSel
          ? activeStickerSel.id
          : activePipSel
          ? activePipSel.id
          : activeBlurSel
          ? activeBlurSel.id
          : null;

        const hasLayerAction = Boolean(activeLayerKind && activeLayerId);
        const cutTarget = activeTool === 'cut' ? resolveActiveCutTarget() : null;

        return (
          <div className="shrink-0 bg-[#F1F3FA]/95 dark:bg-[#141821]/95 backdrop-blur-md pt-1.5 pb-1.5 px-3 border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 transition-colors">
            {/* Compact Cut / Trim Sub-Bar Directly Above Timeline when Cut tool is active */}
            {!skipEditMode && activeTool === 'cut' ? (
              <div className="flex items-center gap-1.5 mb-1.5 overflow-x-auto no-scrollbar">
                {cutTarget && (
                  <span className="px-2.5 py-1 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-extrabold text-[#1A1C22] dark:text-[#F3F5FA] max-w-[110px] truncate shrink-0">
                    {cutTarget.label}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSplitSelectedAtPlayhead}
                  className="px-2.5 py-1 rounded-full bg-[#FFD9E0] dark:bg-[#FF4D6D]/25 border border-[#D91B42] dark:border-[#FF4D6D] text-[10px] font-bold text-[#7B0A23] dark:text-[#FFD9E0] whitespace-nowrap shrink-0 active:scale-95 transition-all"
                >
                  ✂️ Split at Playhead
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelectedPart}
                  className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500 text-[10px] font-bold text-rose-600 dark:text-rose-300 whitespace-nowrap shrink-0 active:scale-95 transition-all"
                >
                  🗑️ Delete Selected Part
                </button>
                <button
                  type="button"
                  onClick={() => setRippleDelete((v) => !v)}
                  className={`px-2.5 py-1 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                    rippleDelete
                      ? 'bg-emerald-500/15 border-emerald-500/70 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#E3E7F2] dark:bg-[#222836] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                  }`}
                >
                  {rippleDelete ? '🔗 Auto-Close Gap: ON' : 'Gap: Keep'}
                </button>
                <button
                  type="button"
                  onClick={() => handleTrimSelectedSide('left')}
                  className="px-2.5 py-1 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-bold text-[#1A1C22] dark:text-[#F3F5FA] whitespace-nowrap shrink-0 active:scale-95 transition-all"
                >
                  ◀ Trim Left
                </button>
                <button
                  type="button"
                  onClick={() => handleTrimSelectedSide('right')}
                  className="px-2.5 py-1 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-bold text-[#1A1C22] dark:text-[#F3F5FA] whitespace-nowrap shrink-0 active:scale-95 transition-all"
                >
                  Trim Right ▶
                </button>
              </div>
            ) : !skipEditMode && hasLayerAction && activeLayerKind && activeLayerId ? (
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-[#1A1C22] dark:text-[#F3F5FA] truncate min-w-0">
                  {activeAudioSel && activeAudioSeg
                    ? `♪ ${activeAudioSel.title} · ${(activeAudioSeg.endTime - activeAudioSeg.startTime).toFixed(1)}s`
                    : activeEffectSel
                    ? `${activeEffectSel.glyph} ${activeEffectSel.label} · ${(activeEffectSel.endTime - activeEffectSel.startTime).toFixed(1)}s`
                    : activeFrameSel
                    ? `🖼️ ${activeFrameSel.frame.name} · ${(activeFrameSel.endTime - activeFrameSel.startTime).toFixed(1)}s`
                    : activeTextSel
                    ? `T "${activeTextSel.text || 'Text'}" · ${((activeTextSel.endTime ?? totalDuration) - (activeTextSel.startTime ?? 0)).toFixed(1)}s`
                    : activeStickerSel
                    ? `Sticker · ${((activeStickerSel.endTime ?? totalDuration) - (activeStickerSel.startTime ?? 0)).toFixed(1)}s`
                    : activeBlurSel
                    ? `💧 Blur (${activeBlurSel.shape === 'round' ? 'Round' : 'Square'}) · ${Math.round(activeBlurSel.intensity ?? 65)}%`
                    : `PIP · ${((activePipSel?.endTime ?? totalDuration) - (activePipSel?.startTime ?? 0)).toFixed(1)}s`}
                </span>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-[66%] shrink-0">
                  <button
                    type="button"
                    aria-label="Cut selected layer"
                    onClick={handleSplitSelectedAtPlayhead}
                    className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] hover:border-pink-400 active:scale-95 transition-all shrink-0"
                  >
                    <Scissors className="w-3 h-3" />
                  </button>
                  {(() => {
                    const activeObj =
                      activeAudioSeg ||
                      activeEffectSel ||
                      activeFrameSel ||
                      activeTextSel ||
                      activeStickerSel ||
                      activePipSel ||
                      activeBlurSel;
                    if (!activeObj || !activeLayerKind) return null;
                    const gapInfo = getPrevGapForLayer(activeLayerKind, activeObj);
                    if (gapInfo.gap <= 0.1) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => snapLayerLeftToNeighbor(activeLayerKind, activeObj)}
                        className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/60 text-[10px] font-bold text-purple-700 dark:text-purple-200 active:scale-95 transition-all shrink-0"
                      >
                        {gapInfo.prevEnd === 0 ? 'Snap 0:00' : 'Close Gap ◀'}
                      </button>
                    );
                  })()}
                  {activeAudioSel && activeAudioSeg && (
                    <>
                      <button
                        type="button"
                        onClick={() => setRippleDelete((v) => !v)}
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold active:scale-95 transition-all shrink-0 ${
                          rippleDelete
                            ? 'bg-emerald-500/15 border-emerald-500/70 text-emerald-700 dark:text-emerald-300'
                            : 'bg-[#E3E7F2] dark:bg-[#222836] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                        }`}
                      >
                        {rippleDelete ? '🔗 Ripple' : 'Keep Gap'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState((p) => ({
                            ...p,
                            musicVolume: Math.max(0, Number((p.musicVolume - 0.15).toFixed(2))),
                          }))
                        }
                        className="px-2 py-0.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:border-purple-400 active:scale-95 transition-all shrink-0"
                      >
                        Vol -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState((p) => ({
                            ...p,
                            musicVolume: Math.min(1, Number((p.musicVolume + 0.15).toFixed(2))),
                          }))
                        }
                        className="px-2 py-0.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:border-purple-400 active:scale-95 transition-all shrink-0"
                      >
                        Vol +
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          replacingAudioSegIdRef.current = activeAudioSeg.id;
                          setSelectedAudioCategory(null);
                          setAudioSearch('');
                          setShowMusicStoreModal(true);
                        }}
                        className="px-2 py-0.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:border-purple-400 active:scale-95 transition-all shrink-0"
                      >
                        Change
                      </button>
                    </>
                  )}

                  {activeTextSel && (
                    <button
                      type="button"
                      onClick={() => openInlineTextEditor(activeTextSel.id)}
                      className="px-2.5 py-0.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:border-sky-400 active:scale-95 transition-all shrink-0"
                    >
                      Edit
                    </button>
                  )}

                  {activeStickerSel && (
                    <button
                      type="button"
                      aria-label="Duplicate sticker layer"
                      onClick={() => duplicateOverlay(activeStickerSel.id)}
                      className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] hover:border-amber-400 active:scale-95 transition-all shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}

                  {activePipSel && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState((p) => {
                            const prevPips = Array.isArray(p.pips) ? p.pips : p.pip ? [p.pip] : [];
                            const nextPips = prevPips.map((item) =>
                              item.id === activePipSel.id ? { ...item, rounded: !item.rounded } : item
                            );
                            return { ...p, pips: nextPips, pip: nextPips[0] || null };
                          })
                        }
                        className="px-2 py-0.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:border-emerald-400 active:scale-95 transition-all shrink-0"
                      >
                        {activePipSel.rounded ? 'Square' : 'Round'}
                      </button>
                      <button
                        type="button"
                        aria-label="Duplicate PIP layer"
                        onClick={() => duplicateOverlay(activePipSel.id)}
                        className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] hover:border-emerald-400 active:scale-95 transition-all shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </>
                  )}

                  {activeBlurSel && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState((p) => ({
                            ...p,
                            blurSegments: (p.blurSegments || []).map((b) =>
                              b.id === activeBlurSel.id
                                ? { ...b, shape: b.shape === 'round' ? 'square' : 'round' }
                                : b
                            ),
                          }))
                        }
                        className="px-2 py-0.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[10px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:border-sky-400 active:scale-95 transition-all shrink-0"
                      >
                        {activeBlurSel.shape === 'round' ? 'Square' : 'Round'}
                      </button>
                      <button
                        type="button"
                        aria-label="Duplicate blur layer"
                        onClick={() => duplicateOverlay(activeBlurSel.id)}
                        className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] hover:border-sky-400 active:scale-95 transition-all shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    aria-label="Delete selected layer"
                    onClick={handleDeleteSelectedPart}
                    className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-rose-500/50 text-rose-500 dark:text-rose-400 hover:bg-rose-500/15 active:scale-95 transition-all shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Close layer controls"
                    onClick={() => {
                      setSelectedLayer(null);
                      setSelectedOverlayId(null);
                    }}
                    className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2] active:scale-95 transition-all shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : (
              selectedClip &&
              !skipEditMode && (
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium text-[#4A4E5C] dark:text-[#A8B0C2] truncate">
                    {selectedClip.title} ·{' '}
                    <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA] font-bold">
                      {formatTime(
                        liveClipTrimPreview && liveClipTrimPreview.clipId === selectedClip.id
                          ? liveClipTrimPreview.trimEnd - liveClipTrimPreview.trimStart
                          : selectedClip.trimEnd - selectedClip.trimStart
                      )}
                    </span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="Split clip"
                      onClick={handleSplitSelectedAtPlayhead}
                      className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA] hover:border-indigo-400 active:scale-95 transition-all"
                    >
                      <Scissors className="w-3 h-3" />
                    </button>
                    {editorState.clips.length > 1 && (
                      <button
                        type="button"
                        aria-label="Delete selected clip"
                        onClick={handleDeleteSelectedPart}
                        className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-rose-500/50 text-rose-500 dark:text-rose-400 hover:bg-rose-500/15 active:scale-95 transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )
            )}

            {/* Compact Timeline Zoom Slider + -/+ & Fit Bar directly above timeline ruler */}
            {(() => {
              const zoomLogDenom = Math.max(0.0001, Math.log(MAX_PIXELS_PER_SECOND / minTimelinePps));
              const zoomNorm = Math.max(
                0,
                Math.min(1, Math.log(effectiveTimelinePps / minTimelinePps) / zoomLogDenom)
              );
              const zoomSliderPct = Math.round(zoomNorm * 100);
              const isFitted = Math.abs(effectiveTimelinePps - fitTimelinePps) <= Math.max(0.08, fitTimelinePps * 0.12);
              const zoomScaleLabel = `${Math.round((effectiveTimelinePps / DEFAULT_PIXELS_PER_SECOND) * 100)}%`;

              return (
                <div className="flex items-center justify-between gap-2 mb-1 px-0.5">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <button
                      type="button"
                      aria-label="Zoom out timeline"
                      onClick={() => applyTimelineZoom(effectiveTimelinePps / 1.35)}
                      disabled={effectiveTimelinePps <= minTimelinePps + 0.01}
                      className="w-6 h-6 rounded-md bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 flex items-center justify-center text-[#1A1C22] dark:text-[#F3F5FA] disabled:opacity-35 hover:border-indigo-400 active:scale-95 transition-all shrink-0"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <ZoomOut className="w-3 h-3 text-[#6B7280] dark:text-zinc-400 shrink-0 hidden sm:block" />
                    <input
                      type="range"
                      aria-label="Timeline zoom"
                      min={0}
                      max={100}
                      step={1}
                      value={zoomSliderPct}
                      onChange={(e) => {
                        const t = Math.max(0, Math.min(1, Number(e.target.value) / 100));
                        const nextPps = minTimelinePps * Math.pow(MAX_PIXELS_PER_SECOND / minTimelinePps, t);
                        applyTimelineZoom(nextPps);
                      }}
                      className="flex-1 min-w-[60px] h-1.5 accent-[#EC4899] cursor-pointer"
                    />
                    <ZoomIn className="w-3 h-3 text-[#6B7280] dark:text-zinc-400 shrink-0 hidden sm:block" />
                    <button
                      type="button"
                      aria-label="Zoom in timeline"
                      onClick={() => applyTimelineZoom(effectiveTimelinePps * 1.35)}
                      disabled={effectiveTimelinePps >= MAX_PIXELS_PER_SECOND - 0.1}
                      className="w-6 h-6 rounded-md bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 flex items-center justify-center text-[#1A1C22] dark:text-[#F3F5FA] disabled:opacity-35 hover:border-indigo-400 active:scale-95 transition-all shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-mono tabular-nums text-[#4A4E5C] dark:text-[#A8B0C2] min-w-[34px] text-right">
                      {zoomScaleLabel}
                    </span>
                    <button
                      type="button"
                      aria-label={isFitted ? 'Reset timeline zoom to default' : 'Fit full duration on screen'}
                      onClick={() =>
                        applyTimelineZoom(isFitted ? DEFAULT_PIXELS_PER_SECOND : fitTimelinePps)
                      }
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all active:scale-95 ${
                        isFitted
                          ? 'bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] text-white border-transparent shadow-sm'
                          : 'bg-[#E3E7F2] dark:bg-[#222836] text-[#1A1C22] dark:text-[#F3F5FA] border-[#737786]/20 dark:border-[#C8CEE0]/14 hover:border-pink-400'
                      }`}
                    >
                      {isFitted ? '1x' : 'Fit'}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Unlimited Scrollable Multi-Track Synchronized Viewport + Two-Finger Pinch-to-Zoom + Central Playhead */}
            <div
              ref={timelineViewportRef}
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  const dist = Math.max(10, Math.hypot(dx, dy));
                  timelinePinchRef.current = {
                    initialDist: dist,
                    initialPps: timelinePpsRef.current,
                  };
                  setIsPinchingTimeline(true);
                }
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 2 && timelinePinchRef.current) {
                  if (e.cancelable) e.preventDefault();
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  const dist = Math.max(10, Math.hypot(dx, dy));
                  const scaleRatio = dist / timelinePinchRef.current.initialDist;
                  applyTimelineZoom(timelinePinchRef.current.initialPps * scaleRatio);
                }
              }}
              onTouchEnd={(e) => {
                if (e.touches.length < 2 && timelinePinchRef.current) {
                  timelinePinchRef.current = null;
                  setIsPinchingTimeline(false);
                }
              }}
              onTouchCancel={() => {
                timelinePinchRef.current = null;
                setIsPinchingTimeline(false);
              }}
              onWheel={(e) => {
                if (e.ctrlKey || e.metaKey) {
                  e.preventDefault();
                  const factor = Math.exp(-e.deltaY * 0.006);
                  applyTimelineZoom(timelinePpsRef.current * factor);
                }
              }}
              className="relative w-full min-h-[64px] max-h-[165px] overflow-hidden"
            >
              <div
                ref={timelineScrollRef}
                onScroll={handleTimelineScroll}
                style={{
                  WebkitOverflowScrolling: 'touch',
                  touchAction: isPinchingTimeline || isDraggingTimelineItem ? 'none' : 'pan-x pan-y',
                }}
                className={`w-full max-h-[165px] overflow-y-auto overscroll-x-contain studio-scrollbar flex items-start ${
                  isPinchingTimeline || isDraggingTimelineItem
                    ? 'overflow-x-hidden'
                    : 'overflow-x-auto touch-pan-x touch-pan-y'
                } ${activeLayerCount > 2 ? 'pr-1' : ''}`}
              >
                <div className="flex flex-col pl-[48%] pr-[52%] py-0.5">
                  <div className="flex items-center h-[40px] shrink-0">
                    {editorState.clips.map((clip, index) => {
                      const isSelected = selectedClipId === clip.id && !selectedLayer;
                      const tCrop = clip.crop || DEFAULT_CROP;
                      const tSafeW = Math.max(0.05, tCrop.width || 1);
                      const tSafeH = Math.max(0.05, tCrop.height || 1);
                      const tShiftX = (0.5 - ((tCrop.x || 0) + tSafeW / 2)) * 100;
                      const tShiftY = (0.5 - ((tCrop.y || 0) + tSafeH / 2)) * 100;
                      const tRot = (clip.rotation || 0) + (tCrop.fineAngle || 0);

                      return (
                        <React.Fragment key={clip.id}>
                          <WebTimelineClipStrip
                            clip={clip}
                            isSelected={isSelected}
                            pixelsPerSecond={effectiveTimelinePps}
                            onSelect={() => {
                              setSelectedLayer(null);
                              setSelectedOverlayId(null);
                              setSelectedClipId(clip.id);
                            }}
                            onCommitTrim={(id, s, e) => {
                              setLiveClipTrimPreview(null);
                              updateClipTrimRange(id, s, e);
                            }}
                            onPreviewTrim={handlePreviewClipTrim}
                            onDragStateChange={handleTimelineDragStateChange}
                            thumbContent={
                              <div
                                style={{
                                  width: `${(1 / tSafeW) * 100}%`,
                                  height: `${(1 / tSafeH) * 100}%`,
                                  flexShrink: 0,
                                  transform: `translate(${tShiftX}%, ${tShiftY}%) scale(${tCrop.zoom || 1}) rotate(${tRot}deg) scaleX(${
                                    clip.flipH ? -1 : 1
                                  }) scaleY(${clip.flipV ? -1 : 1})`,
                                }}
                              >
                                {clip.type === 'video' ? (
                                  <video
                                    src={clip.src}
                                    muted
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <img
                                    src={clip.src}
                                    alt={clip.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                            }
                          />

                          {index < editorState.clips.length - 1 && (
                            <button
                              type="button"
                              aria-label="Edit clip transition"
                              onClick={() => setActiveTool('effect')}
                              className={`w-4 h-4 -mx-1 z-10 shrink-0 rounded-full bg-white text-zinc-900 flex items-center justify-center shadow hover:scale-105 transition-transform touch-pan-x touch-pan-y ${
                                isSelected ? 'pointer-events-none opacity-45' : ''
                              }`}
                            >
                              <ChevronRight className="w-3 h-3 stroke-[2.5]" />
                            </button>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Music Track Segments (Purple/Pink, unlimited, 1-tap selectable & splittable) */}
                  {!skipEditMode &&
                    effectiveAudioSegments.map((seg, idx) => (
                      <WebTimelineLayerTrack
                        key={`layer-aud-${seg.id}`}
                        label={
                          effectiveAudioSegments.length > 1
                            ? `${seg.track.title} (${idx + 1})`
                            : seg.track.title
                        }
                        bgClass="bg-gradient-to-r from-purple-600/95 to-pink-500/95"
                        borderClass="border-pink-300/60"
                        startTime={seg.startTime}
                        endTime={Math.max(seg.startTime + 0.2, seg.endTime)}
                        maxDuration={Math.max(
                          totalDuration,
                          seg.endTime,
                          seg.startTime + Math.max(0.5, (seg.track?.duration || 240) - (seg.sourceStart || 0))
                        )}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...effectiveAudioSegments
                            .filter((other) => other.id !== seg.id)
                            .flatMap((other) => [other.startTime, other.endTime]),
                        ]}
                        isSelected={selectedLayer?.kind === 'audio' && selectedLayer?.id === seg.id}
                        leftSlot={<AudioWaveform className="w-3 h-3" />}
                        onSelect={() => {
                          setSelectedOverlayId(null);
                          setSelectedLayer({ kind: 'audio', id: seg.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('audio', seg.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* Text Track Bars (Blue/Cyan) */}
                  {!skipEditMode &&
                    editorState.texts.map((txt, idx) => (
                      <WebTimelineLayerTrack
                        key={`layer-txt-${txt.id}`}
                        label={txt.text ? txt.text : `Text ${idx + 1}`}
                        bgClass="bg-gradient-to-r from-sky-600/95 to-cyan-500/95"
                        borderClass="border-cyan-300/60"
                        startTime={txt.startTime ?? 0}
                        endTime={Math.min(
                          totalDuration,
                          Math.max((txt.startTime ?? 0) + 0.2, txt.endTime ?? totalDuration)
                        )}
                        maxDuration={totalDuration}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...editorState.texts
                            .filter((other) => other.id !== txt.id)
                            .flatMap((other) => [other.startTime ?? 0, other.endTime ?? totalDuration]),
                        ]}
                        isSelected={selectedLayer?.kind === 'text' && selectedLayer?.id === txt.id}
                        leftSlot={<span className="text-[10px] font-black">T</span>}
                        onSelect={() => {
                          setSelectedOverlayId(txt.id);
                          setSelectedLayer({ kind: 'text', id: txt.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('text', txt.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* Sticker Track Bars (Amber/Yellow) */}
                  {!skipEditMode &&
                    editorState.stickers.map((stk, idx) => (
                      <WebTimelineLayerTrack
                        key={`layer-stk-${stk.id}`}
                        label={stk.imageUri ? `Sticker ${idx + 1}` : `${stk.emoji || '✨'} Sticker`}
                        bgClass="bg-gradient-to-r from-amber-600/95 to-yellow-500/95"
                        borderClass="border-yellow-200/70"
                        startTime={stk.startTime ?? 0}
                        endTime={Math.min(
                          totalDuration,
                          Math.max((stk.startTime ?? 0) + 0.2, stk.endTime ?? totalDuration)
                        )}
                        maxDuration={totalDuration}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...editorState.stickers
                            .filter((other) => other.id !== stk.id)
                            .flatMap((other) => [other.startTime ?? 0, other.endTime ?? totalDuration]),
                        ]}
                        isSelected={selectedLayer?.kind === 'sticker' && selectedLayer?.id === stk.id}
                        leftSlot={
                          stk.imageUri ? (
                            <img
                              src={stk.imageUri}
                              alt="Sticker"
                              className="w-3.5 h-3.5 rounded object-cover"
                            />
                          ) : (
                            <span className="text-[11px] leading-none">{stk.emoji || '⭐'}</span>
                          )
                        }
                        onSelect={() => {
                          setSelectedOverlayId(stk.id);
                          setSelectedLayer({ kind: 'sticker', id: stk.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('sticker', stk.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* PIP Photo/Video Track Bars (Green, unlimited multi-PIP) */}
                  {!skipEditMode &&
                    effectivePips.map((pipItem, idx) => (
                      <WebTimelineLayerTrack
                        key={`layer-pip-${pipItem.id}`}
                        label={
                          effectivePips.length > 1
                            ? `${pipItem.type === 'video' ? 'PIP Video' : 'PIP Photo'} (${idx + 1})`
                            : pipItem.type === 'video'
                            ? 'PIP Video'
                            : 'PIP Photo'
                        }
                        bgClass="bg-gradient-to-r from-emerald-600/95 to-teal-500/95"
                        borderClass="border-emerald-300/60"
                        startTime={pipItem.startTime ?? 0}
                        endTime={Math.min(
                          totalDuration,
                          Math.max((pipItem.startTime ?? 0) + 0.2, pipItem.endTime ?? totalDuration)
                        )}
                        maxDuration={totalDuration}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...effectivePips
                            .filter((other) => other.id !== pipItem.id)
                            .flatMap((other) => [other.startTime ?? 0, other.endTime ?? totalDuration]),
                        ]}
                        isSelected={selectedLayer?.kind === 'pip' && selectedLayer?.id === pipItem.id}
                        leftSlot={
                          pipItem.src ? (
                            <img
                              src={pipItem.src}
                              alt="PIP"
                              className="w-3.5 h-3.5 rounded object-cover"
                            />
                          ) : (
                            <Layers className="w-3 h-3" />
                          )
                        }
                        onSelect={() => {
                          setSelectedOverlayId(pipItem.id);
                          setSelectedLayer({ kind: 'pip', id: pipItem.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('pip', pipItem.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* Spot Effect & Animation Track Bars (Magenta/Violet, default 2.0s, movable & trimmable 0.5s+) */}
                  {!skipEditMode &&
                    effectiveEffectSegments.map((efSeg) => (
                      <WebTimelineLayerTrack
                        key={`layer-fx-${efSeg.id}`}
                        label={efSeg.label}
                        bgClass="bg-gradient-to-r from-fuchsia-600/95 to-violet-500/95"
                        borderClass="border-fuchsia-300/70"
                        startTime={efSeg.startTime}
                        endTime={Math.min(
                          totalDuration,
                          Math.max(efSeg.startTime + 0.5, efSeg.endTime)
                        )}
                        maxDuration={totalDuration}
                        minDuration={0.5}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...effectiveEffectSegments
                            .filter((other) => other.id !== efSeg.id)
                            .flatMap((other) => [other.startTime, other.endTime]),
                        ]}
                        isSelected={selectedLayer?.kind === 'effect' && selectedLayer?.id === efSeg.id}
                        leftSlot={<span className="text-[11px] leading-none">{efSeg.glyph || '✨'}</span>}
                        onSelect={() => {
                          setSelectedOverlayId(null);
                          setSelectedLayer({ kind: 'effect', id: efSeg.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('effect', efSeg.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* Animated Frame Border Track Bars (Amber/Rose Gold, movable & trimmable 0.5s+) */}
                  {!skipEditMode &&
                    effectiveFrameSegments.map((frSeg) => (
                      <WebTimelineLayerTrack
                        key={`layer-fr-${frSeg.id}`}
                        label={frSeg.frame.name}
                        bgClass="bg-gradient-to-r from-amber-500/95 to-rose-500/95"
                        borderClass="border-amber-200/75"
                        startTime={frSeg.startTime}
                        endTime={Math.min(
                          totalDuration,
                          Math.max(frSeg.startTime + 0.5, frSeg.endTime)
                        )}
                        maxDuration={totalDuration}
                        minDuration={0.5}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...effectiveFrameSegments
                            .filter((other) => other.id !== frSeg.id)
                            .flatMap((other) => [other.startTime, other.endTime]),
                        ]}
                        isSelected={selectedLayer?.kind === 'frame' && selectedLayer?.id === frSeg.id}
                        leftSlot={
                          <span className="text-[11px] leading-none">
                            {frSeg.frame.emojis?.[0] || '🖼️'}
                          </span>
                        }
                        onSelect={() => {
                          setSelectedOverlayId(null);
                          setSelectedLayer({ kind: 'frame', id: frSeg.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('frame', frSeg.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* Selective Blur Track Bars (Cyan/Indigo, movable & trimmable 0.2s+) */}
                  {!skipEditMode &&
                    effectiveBlurSegments.map((blurSeg, idx) => (
                      <WebTimelineLayerTrack
                        key={`layer-blur-${blurSeg.id}`}
                        label={`Blur ${blurSeg.shape === 'round' ? 'Round' : 'Square'}${effectiveBlurSegments.length > 1 ? ` (${idx + 1})` : ''} · ${Math.round(blurSeg.intensity ?? 65)}%`}
                        bgClass="bg-gradient-to-r from-sky-500/95 to-indigo-500/95"
                        borderClass="border-sky-300/75"
                        startTime={blurSeg.startTime ?? 0}
                        endTime={Math.min(
                          totalDuration,
                          Math.max((blurSeg.startTime ?? 0) + 0.2, blurSeg.endTime ?? totalDuration)
                        )}
                        maxDuration={totalDuration}
                        pixelsPerSecond={effectiveTimelinePps}
                        snapTargets={[
                          0,
                          currentTime,
                          ...effectiveBlurSegments
                            .filter((other) => other.id !== blurSeg.id)
                            .flatMap((other) => [other.startTime ?? 0, other.endTime ?? totalDuration]),
                        ]}
                        isSelected={selectedLayer?.kind === 'blur' && selectedLayer?.id === blurSeg.id}
                        leftSlot={<Droplets className="w-3 h-3" />}
                        onSelect={() => {
                          setSelectedOverlayId(blurSeg.id);
                          setSelectedLayer({ kind: 'blur', id: blurSeg.id });
                        }}
                        onCommitRange={(s, e) => updateLayerTiming('blur', blurSeg.id, s, e)}
                        onDragStateChange={handleTimelineDragStateChange}
                      />
                    ))}

                  {/* Time ruler ticks */}
                  <div className="flex items-center mt-1 shrink-0">
                    {ticks.map((sec) => (
                      <div
                        key={sec}
                        style={{ width: `${effectiveTimelinePps * rulerTickStep}px` }}
                        className="shrink-0 text-[9px] font-mono tabular-nums text-[#6B7280] dark:text-zinc-500 flex items-center gap-2 whitespace-nowrap overflow-hidden"
                      >
                        <span>{formatRulerTick(sec)}</span>
                        <span className="opacity-45">·</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Central Playhead Needle */}
              <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 bottom-0.5 w-[2.5px] bg-[#4F46E5] dark:bg-white rounded-full z-30 shadow-[0_0_8px_rgba(99,102,241,0.5)] dark:shadow-[0_0_6px_rgba(255,255,255,0.65)]" />
            </div>

            {/* Current / Total Duration Counters */}
            <div className="flex items-center justify-center gap-6 mt-0.5 font-mono text-[11px] tabular-nums">
              <span className="text-[#111827] dark:text-white font-bold">{formatTime(currentTime)}</span>
              <span className="text-[#6B7280] dark:text-zinc-500 font-medium">{formatTime(totalDuration)}</span>
            </div>
          </div>
        );
      })()}

      {/* CONTEXTUAL TOOL DRAWER (Material 3 Bottom Sheet with Drag Handle) */}
      {activeTool &&
        activeTool !== 'audio' &&
        activeTool !== 'sticker' &&
        !skipEditMode &&
        !isFullscreen &&
        !inlineTextSession && (
        <div
          className={`shrink-0 px-4 overflow-y-auto studio-scrollbar backdrop-blur-md transition-colors bg-[#E3E7F2]/95 dark:bg-[#191D28]/96 border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-t-[28px] pt-1 pb-3 text-[#1A1C22] dark:text-[#F3F5FA] ${
            activeTool === 'effect'
              ? 'max-h-[268px]'
              : activeTool === 'pip' || activeTool === 'blur'
              ? 'max-h-[245px]'
              : 'max-h-[192px]'
          }`}
        >
          <div className="flex justify-center pt-1 pb-2">
            <span className="w-9 h-1 rounded-full bg-[#737786]/40 dark:bg-[#C8CEE0]/35" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#1A1C22] dark:text-[#F3F5FA]">
              {tools.find((t) => t.id === activeTool)?.label}
            </span>
            <button
              type="button"
              onClick={() => {
                if (activeTool === 'crop') {
                  applyDraftCrop();
                  return;
                }
                setActiveTool(null);
              }}
              aria-label="Close tool panel"
              className="w-7 h-7 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] text-white flex items-center justify-center hover:brightness-110 active:scale-95 transition-all shadow-sm"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>

          {activeTool === 'canvas' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setEditorState((p) => ({ ...p, aspectId: preset.id }))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border active:scale-95 transition-all ${
                      editorState.aspectId === preset.id
                        ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                        : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorState((p) => ({ ...p, canvasBlur: !p.canvasBlur }))}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                    editorState.canvasBlur
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Blur BG
                </button>
                <button
                  type="button"
                  onClick={() => setShowCanvasSpectrum((v) => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                    showCanvasSpectrum
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  Spectrum
                </button>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {CANVAS_BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      aria-label={bg.label}
                      onClick={() =>
                        setEditorState((p) => ({ ...p, canvasBg: bg.color, canvasGradient: null }))
                      }
                      style={{ backgroundColor: bg.color }}
                      className={`w-6 h-6 rounded-full shrink-0 border-2 ${
                        editorState.canvasBg === bg.color ? 'border-white scale-110' : 'border-zinc-700'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {showCanvasSpectrum && (
                <SpectrumColorPicker
                  color={editorState.canvasBg}
                  recentColors={editorState.recentColors || []}
                  onChangeColor={(c) =>
                    setEditorState((p) => ({ ...p, canvasBg: c, canvasGradient: null }))
                  }
                  onCommitRecent={pushRecentColor}
                />
              )}
            </div>
          )}

          {/* Dedicated Music Store & Unlimited Sticker Store Modals render cleanly at screen level */}

          {activeTool === 'text' && null}

          {activeTool === 'effect' &&
            (() => {
              const currentClipEffect: EffectId = activeSpotEffectSeg?.effectId || 'none';
              const clearActiveSpotEffects = () => {
                setEditorState((p) => {
                  const list = p.effectSegments || [];
                  const filtered = list.filter(
                    (ef) =>
                      !(
                        Boolean(ef.effectId && ef.effectId !== 'none') &&
                        (ef.id === selectedLayer?.id ||
                          (currentTime >= ef.startTime && currentTime <= ef.endTime))
                      )
                  );
                  return {
                    ...p,
                    effectId: 'none',
                    clips: p.clips.map((c) => (c.effectId && c.effectId !== 'none' ? { ...c, effectId: 'none' } : c)),
                    effectSegments: filtered,
                  };
                });
                if (selectedLayer?.kind === 'effect') setSelectedLayer(null);
                showToast('Removed active effect at playhead');
              };
              const filteredEffects =
                effectCategory === 'all'
                  ? VISUAL_EFFECTS
                  : VISUAL_EFFECTS.filter((ef) => ef.category === effectCategory);
              const activeMeta = VISUAL_EFFECTS.find((ef) => ef.id === currentClipEffect);

              return (
                <div className="space-y-2.5">
                  {/* Category Pills + None/Reset */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={clearActiveSpotEffects}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 flex items-center gap-1 active:scale-95 transition-all ${
                        currentClipEffect === 'none'
                          ? 'bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] border-white/25 text-white shadow-[0_0_12px_rgba(236,72,153,0.35)]'
                          : 'bg-[#12141E]/90 border-white/12 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      Remove at Playhead
                    </button>
                    {EFFECT_CATEGORIES.map((cat) => {
                      const isCatActive = effectCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setEffectCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                            isCatActive
                              ? 'bg-gradient-to-r from-[#EC4899]/90 to-[#8B5CF6]/90 border-[#EC4899] text-white shadow-[0_0_12px_rgba(139,92,246,0.35)]'
                              : 'bg-[#12141E]/80 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Effect Status Bar */}
                  <div className="flex items-center justify-between text-[10.5px] px-0.5 text-zinc-400">
                    <span>
                      Tap to drop <strong className="text-white">2.0s spot track</strong> · {filteredEffects.length} fx
                    </span>
                    <span className="font-semibold text-[#F472B6] truncate max-w-[160px]">
                      {activeMeta ? `Playing: ${activeMeta.glyph} ${activeMeta.label}` : `${effectiveEffectSegments.length} spot bar(s)`}
                    </span>
                  </div>

                  {/* Dark-Glass Effect Grid */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {filteredEffects.map((ef) => {
                      const isActive = currentClipEffect === ef.id;
                      return (
                        <button
                          key={ef.id}
                          type="button"
                          onClick={() =>
                            addEffectSpotSegment({
                              effectId: ef.id,
                              label: ef.label,
                              glyph: ef.glyph,
                              accent: ef.accent,
                            })
                          }
                          className={`relative rounded-xl px-2 py-2 border text-center flex flex-col items-center justify-center gap-1 active:scale-95 transition-all ${
                            isActive
                              ? 'bg-gradient-to-br from-[#EC4899]/28 to-[#8B5CF6]/28 border-[#EC4899] text-white shadow-[0_0_14px_rgba(236,72,153,0.32)]'
                              : 'bg-[#121520]/85 border-white/10 text-zinc-200 hover:bg-[#191D2D] hover:border-white/25'
                          }`}
                        >
                          {isActive && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] text-white flex items-center justify-center shadow">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                          <span className="text-base leading-none">{ef.glyph}</span>
                          <span className="text-[10.5px] font-semibold leading-tight line-clamp-1 w-full">
                            {ef.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Transitions Row */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-white/10">
                    {TRANSITIONS.map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => setEditorState((p) => ({ ...p, transitionId: tr.id }))}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                          editorState.transitionId === tr.id
                            ? 'bg-[#262D42] border-[#8B93FF] text-[#DCE1FF]'
                            : 'bg-[#121520]/80 border-white/10 text-zinc-400'
                        }`}
                      >
                        Transition · {tr.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

          {activeTool === 'filter' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {COLOR_FILTERS.map((flt) => (
                  <button
                    key={flt.id}
                    type="button"
                    onClick={() => setEditorState((p) => ({ ...p, filterId: flt.id }))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                      editorState.filterId === flt.id
                        ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                        : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                    }`}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                    <span>Brightness</span>
                    <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                      {editorState.brightness > 0 ? '+' : ''}
                      {Math.round(editorState.brightness * 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.5}
                    max={0.5}
                    step={0.05}
                    value={editorState.brightness}
                    onChange={(e) =>
                      setEditorState((p) => ({ ...p, brightness: Number(e.target.value) }))
                    }
                    className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                    <span>Contrast</span>
                    <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                      {editorState.contrast > 0 ? '+' : ''}
                      {Math.round(editorState.contrast * 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.4}
                    max={0.8}
                    step={0.05}
                    value={editorState.contrast}
                    onChange={(e) =>
                      setEditorState((p) => ({ ...p, contrast: Number(e.target.value) }))
                    }
                    className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                  />
                </label>
              </div>
            </div>
          )}

          {activeTool === 'pip' && (() => {
            const activePip =
              effectivePips.find((p) => p.id === (selectedLayer?.id || selectedOverlayId)) ||
              effectivePips[effectivePips.length - 1] ||
              null;
            const pipOpacityPct = Math.round(((activePip?.opacity ?? 1) * 100));
            const pipBlend: PipBlendMode = activePip?.blendMode || 'normal';
            return (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => pipInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Add PIP Media
                  </button>
                  <button
                    type="button"
                    onClick={addSamplePip}
                    className="px-3.5 py-1.5 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-xs font-semibold text-[#1A1C22] dark:text-[#F3F5FA] whitespace-nowrap shrink-0 active:scale-95 transition-all"
                  >
                    Use Sample Portrait
                  </button>
                  {activePip && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState((p) => {
                            const prevPips = Array.isArray(p.pips) ? p.pips : p.pip ? [p.pip] : [];
                            const nextPips = prevPips.map((item) =>
                              item.id === activePip.id ? { ...item, rounded: !item.rounded } : item
                            );
                            return { ...p, pips: nextPips, pip: nextPips[0] || null };
                          })
                        }
                        className="px-3.5 py-1.5 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-xs font-semibold text-[#1A1C22] dark:text-[#F3F5FA] whitespace-nowrap shrink-0 active:scale-95 transition-all"
                      >
                        {activePip.rounded ? 'Square Edge' : 'Rounded Edge'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOverlay(activePip.id)}
                        className="px-3.5 py-1.5 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-rose-500/60 text-xs font-semibold text-rose-500 dark:text-rose-400 whitespace-nowrap shrink-0 active:scale-95 transition-all"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>

                {activePip && (
                  <div className="bg-[#F1F3FA]/80 dark:bg-[#141821]/85 border border-[#737786]/15 dark:border-[#C8CEE0]/12 rounded-2xl p-2.5 space-y-2">
                    <label className="block">
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                        <span className="text-[#4A4E5C] dark:text-[#A8B0C2]">
                          Overlay Opacity {pipOpacityPct < 99 ? '· Shadow Blend' : ''}
                        </span>
                        <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA] font-bold">
                          {pipOpacityPct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={pipOpacityPct}
                        onChange={(e) => {
                          const nextOp = Number(e.target.value) / 100;
                          setEditorState((p) => {
                            const prevPips = Array.isArray(p.pips) ? p.pips : p.pip ? [p.pip] : [];
                            const nextPips = prevPips.map((item) =>
                              item.id === activePip.id ? { ...item, opacity: nextOp } : item
                            );
                            return { ...p, pips: nextPips, pip: nextPips[0] || null };
                          });
                        }}
                        className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                      />
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#4A4E5C] dark:text-[#A8B0C2] mr-1">
                        Blend
                      </span>
                      {(
                        [
                          { id: 'normal' as const, label: 'Normal' },
                          { id: 'soft-light' as const, label: 'Soft Light' },
                          { id: 'screen' as const, label: 'Screen' },
                        ]
                      ).map((bm) => (
                        <button
                          key={bm.id}
                          type="button"
                          onClick={() =>
                            setEditorState((p) => {
                              const prevPips = Array.isArray(p.pips) ? p.pips : p.pip ? [p.pip] : [];
                              const nextPips = prevPips.map((item) =>
                                item.id === activePip.id ? { ...item, blendMode: bm.id } : item
                              );
                              return { ...p, pips: nextPips, pip: nextPips[0] || null };
                            })
                          }
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap active:scale-95 transition-all ${
                            pipBlend === bm.id
                              ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                              : 'bg-[#E3E7F2] dark:bg-[#222836] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                          }`}
                        >
                          {bm.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {activeTool === 'blur' && (() => {
            const activeBlur =
              effectiveBlurSegments.find((b) => b.id === (selectedLayer?.id || selectedOverlayId)) ||
              effectiveBlurSegments[effectiveBlurSegments.length - 1] ||
              null;
            const blurIntensity = Math.round(activeBlur?.intensity ?? 65);
            return (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeBlur) {
                        addBlurSegment('square');
                        return;
                      }
                      setEditorState((p) => ({
                        ...p,
                        blurSegments: (p.blurSegments || []).map((b) =>
                          b.id === activeBlur.id ? { ...b, shape: 'square' } : b
                        ),
                      }));
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                      !activeBlur || activeBlur.shape === 'square'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-900 dark:text-sky-200'
                        : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-[2px] border-2 border-current inline-block" />
                    Square
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeBlur) {
                        addBlurSegment('round');
                        return;
                      }
                      setEditorState((p) => ({
                        ...p,
                        blurSegments: (p.blurSegments || []).map((b) =>
                          b.id === activeBlur.id ? { ...b, shape: 'round' } : b
                        ),
                      }));
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                      activeBlur?.shape === 'round'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-900 dark:text-sky-200'
                        : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full border-2 border-current inline-block" />
                    Round
                  </button>
                  <button
                    type="button"
                    onClick={() => addBlurSegment(activeBlur?.shape || 'square')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Blur
                  </button>
                  {activeBlur && (
                    <>
                      <button
                        type="button"
                        onClick={() => duplicateOverlay(activeBlur.id)}
                        className="px-2.5 py-1.5 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-xs font-semibold text-[#1A1C22] dark:text-[#F3F5FA] whitespace-nowrap shrink-0 active:scale-95 transition-all"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOverlay(activeBlur.id)}
                        className="px-3 py-1.5 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-rose-500/60 text-xs font-semibold text-rose-500 dark:text-rose-400 whitespace-nowrap shrink-0 active:scale-95 transition-all"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>

                {activeBlur && (
                  <div className="bg-[#F1F3FA]/80 dark:bg-[#141821]/85 border border-[#737786]/15 dark:border-[#C8CEE0]/12 rounded-2xl p-2.5 space-y-1.5">
                    <label className="block">
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                        <span className="text-[#4A4E5C] dark:text-[#A8B0C2]">
                          Blur Intensity (Drag box or pinch to resize)
                        </span>
                        <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA] font-bold">
                          {blurIntensity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={blurIntensity}
                        onChange={(e) => {
                          const nextInt = Number(e.target.value);
                          setEditorState((p) => ({
                            ...p,
                            blurSegments: (p.blurSegments || []).map((b) =>
                              b.id === activeBlur.id ? { ...b, intensity: nextInt } : b
                            ),
                          }));
                        }}
                        className="w-full accent-sky-500 h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })()}

          {activeTool === 'background' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorState((p) => ({ ...p, canvasBlur: !p.canvasBlur }))}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                    editorState.canvasBlur
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                  }`}
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Blur Media
                </button>
                <button
                  type="button"
                  onClick={() => setShowBgSpectrum((v) => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                    showBgSpectrum
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  Spectrum
                </button>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {CANVAS_BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      aria-label={bg.label}
                      onClick={() =>
                        setEditorState((p) => ({ ...p, canvasBg: bg.color, canvasGradient: null }))
                      }
                      style={{ backgroundColor: bg.color }}
                      className={`w-6 h-6 rounded-full shrink-0 border-2 ${
                        !editorState.canvasGradient && editorState.canvasBg === bg.color
                          ? 'border-white scale-110'
                          : 'border-zinc-500/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {showBgSpectrum && (
                <SpectrumColorPicker
                  color={editorState.canvasBg}
                  recentColors={editorState.recentColors || []}
                  onChangeColor={(c) =>
                    setEditorState((p) => ({ ...p, canvasBg: c, canvasGradient: null }))
                  }
                  onCommitRecent={pushRecentColor}
                />
              )}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {CANVAS_GRADIENTS.map((grad) => (
                  <button
                    key={grad.id}
                    type="button"
                    onClick={() => setEditorState((p) => ({ ...p, canvasGradient: grad.id }))}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                      editorState.canvasGradient === grad.id
                        ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                        : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                    }`}
                  >
                    <span
                      style={{ background: grad.css }}
                      className="w-3.5 h-3.5 rounded-full border border-white/30"
                    />
                    {grad.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'animation' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {(['in', 'out', 'combo'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEditorState((p) => ({ ...p, animationCategory: cat }))}
                      className={`px-3.5 py-1 rounded-full text-xs font-semibold border capitalize active:scale-95 transition-all ${
                        editorState.animationCategory === cat
                          ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                          : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] font-semibold text-[#4A4E5C] dark:text-[#A8B0C2]">
                  Drops 2.0s track at playhead
                </span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {CLIP_ANIMATIONS.map((anim) => {
                  const isAnimActive = activeStageAnimId === anim.id;
                  return (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() => {
                        if (anim.id === 'none') {
                          setEditorState((p) => ({
                            ...p,
                            animationId: 'none',
                            effectSegments: (p.effectSegments || []).filter(
                              (ef) =>
                                !(
                                  Boolean(ef.animationId && ef.animationId !== 'none') &&
                                  (ef.id === selectedLayer?.id ||
                                    (currentTime >= ef.startTime && currentTime <= ef.endTime))
                                )
                            ),
                          }));
                          showToast('Cleared animation at playhead');
                          return;
                        }
                        addEffectSpotSegment({
                          animationId: anim.id,
                          animationDuration: editorState.animationDuration,
                          label: anim.label,
                          glyph: '✨',
                          accent: '#EC4899',
                        });
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                        isAnimActive
                          ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                          : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                      }`}
                    >
                      {anim.label}
                    </button>
                  );
                })}
              </div>
              <label className="block">
                <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                  <span>Animation Speed</span>
                  <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                    {editorState.animationDuration.toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={editorState.animationDuration}
                  onChange={(e) => {
                    const nextDur = Number(e.target.value);
                    setEditorState((p) => ({
                      ...p,
                      animationDuration: nextDur,
                      effectSegments: (p.effectSegments || []).map((ef) =>
                        ef.id === selectedLayer?.id && ef.animationId
                          ? { ...ef, animationDuration: nextDur }
                          : ef
                      ),
                    }));
                  }}
                  className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeTool === 'volume' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setEditorState((p) => ({ ...p, originalMuted: !p.originalMuted }))}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border active:scale-95 transition-all ${
                    editorState.originalMuted
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                  }`}
                >
                  {editorState.originalMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  {editorState.originalMuted ? 'Muted' : 'Mute'}
                </button>
                <span className="text-xs font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                  {editorState.originalMuted ? '0%' : `${Math.round(editorState.originalVolume * 100)}%`}
                </span>
              </div>
              <label className="block">
                <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                  <span>Clip Audio Mixer (0% – 200%)</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={editorState.originalMuted ? 0 : editorState.originalVolume}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setEditorState((p) => ({
                      ...p,
                      originalVolume: val,
                      originalMuted: val === 0,
                    }));
                  }}
                  className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeTool === 'cut' && (() => {
            const cutTarget = resolveActiveCutTarget();
            const isLayerCut = cutTarget && cutTarget.kind !== 'clip';
            const layerSliderMax =
              cutTarget && cutTarget.kind === 'audio'
                ? Math.max(
                    1,
                    totalDuration,
                    cutTarget.item.endTime ?? 0,
                    (cutTarget.item.startTime ?? 0) +
                      Math.max(0.5, (cutTarget.item.track?.duration || 240) - (cutTarget.item.sourceStart || 0))
                  )
                : Math.max(1, totalDuration);
            return (
              <div className="space-y-2.5">
                {isLayerCut ? (
                  <>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCutMode('trim')}
                        className={`px-3.5 py-1 rounded-full text-xs font-semibold border active:scale-95 transition-all ${
                          cutMode === 'trim'
                            ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                            : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                        }`}
                      >
                        Trim Ends
                      </button>
                      <button
                        type="button"
                        onClick={() => setCutMode('middle')}
                        className={`px-3.5 py-1 rounded-full text-xs font-semibold border active:scale-95 transition-all ${
                          cutMode === 'middle'
                            ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                            : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                        }`}
                      >
                        Cut Middle
                      </button>
                    </div>
                    {cutMode === 'trim' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                            <span>Start Time</span>
                            <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                              {(cutTarget.item.startTime ?? 0).toFixed(1)}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={Math.max(0, (cutTarget.item.endTime ?? totalDuration) - 0.5)}
                            step={0.1}
                            value={cutTarget.item.startTime ?? 0}
                            onChange={(e) =>
                              updateLayerTiming(
                                cutTarget.kind as 'audio' | 'text' | 'sticker' | 'pip' | 'effect' | 'frame' | 'blur',
                                cutTarget.item.id,
                                Number(e.target.value),
                                cutTarget.item.endTime ?? totalDuration
                              )
                            }
                            className="w-full accent-teal-500 h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                          />
                        </label>
                        <label className="block">
                          <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                            <span>End Time</span>
                            <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                              {(cutTarget.item.endTime ?? totalDuration).toFixed(1)}s
                            </span>
                          </div>
                          <input
                            type="range"
                            min={(cutTarget.item.startTime ?? 0) + 0.5}
                            max={layerSliderMax}
                            step={0.1}
                            value={cutTarget.item.endTime ?? totalDuration}
                            onChange={(e) =>
                              updateLayerTiming(
                                cutTarget.kind as 'audio' | 'text' | 'sticker' | 'pip' | 'effect' | 'frame' | 'blur',
                                cutTarget.item.id,
                                cutTarget.item.startTime ?? 0,
                                Number(e.target.value)
                              )
                            }
                            className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                          />
                        </label>
                      </div>
                    ) : (() => {
                      const segLen = Math.max(
                        1.0,
                        (cutTarget.item.endTime ?? totalDuration) - (cutTarget.item.startTime ?? 0)
                      );
                      const minSide = cutTarget.kind === 'effect' || cutTarget.kind === 'frame' ? 0.5 : 0.3;
                      const maxMidS = Math.max(minSide + 0.1, Number((segLen - minSide - 0.4).toFixed(1)));
                      const safeMidS = Math.min(cutMidStart, maxMidS);
                      const maxMidE = Math.max(safeMidS + 0.4, Number((segLen - minSide).toFixed(1)));
                      const safeMidE = Math.max(safeMidS + 0.4, Math.min(cutMidEnd, maxMidE));
                      return (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-3">
                            <label className="block">
                              <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                                <span>Cut Start</span>
                                <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">{safeMidS.toFixed(1)}s</span>
                              </div>
                              <input
                                type="range"
                                min={minSide}
                                max={maxMidS}
                                step={0.1}
                                value={safeMidS}
                                onChange={(e) => setCutMidStart(Number(e.target.value))}
                                className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                              />
                            </label>
                            <label className="block">
                              <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                                <span>Cut End</span>
                                <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">{safeMidE.toFixed(1)}s</span>
                              </div>
                              <input
                                type="range"
                                min={safeMidS + 0.4}
                                max={maxMidE}
                                step={0.1}
                                value={safeMidE}
                                onChange={(e) => setCutMidEnd(Number(e.target.value))}
                                className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                              />
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={handleCutMiddle}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 text-white text-xs font-bold transition-all"
                          >
                            <Scissors className="w-3.5 h-3.5" />
                            Remove Middle Section
                          </button>
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  selectedClip && (
                    <>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCutMode('trim')}
                          className={`px-3.5 py-1 rounded-full text-xs font-semibold border active:scale-95 transition-all ${
                            cutMode === 'trim'
                              ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                              : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                          }`}
                        >
                          Trim Ends
                        </button>
                        <button
                          type="button"
                          onClick={() => setCutMode('middle')}
                          className={`px-3.5 py-1 rounded-full text-xs font-semibold border active:scale-95 transition-all ${
                            cutMode === 'middle'
                              ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                              : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                          }`}
                        >
                          Cut Middle
                        </button>
                      </div>
                      {cutMode === 'trim' ? (
                        <div className="grid grid-cols-2 gap-3">
                          <label className="block">
                            <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                              <span>Trim Start</span>
                              <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                                {selectedClip.trimStart.toFixed(1)}s
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={Math.max(0.5, selectedClip.trimEnd - 0.8)}
                              step={0.1}
                              value={selectedClip.trimStart}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setEditorState((p) => ({
                                  ...p,
                                  clips: p.clips.map((c) =>
                                    c.id === selectedClip.id ? { ...c, trimStart: val } : c
                                  ),
                                }));
                              }}
                              className="w-full accent-teal-500 h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                            />
                          </label>
                          <label className="block">
                            <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                              <span>Trim End</span>
                              <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">
                                {selectedClip.trimEnd.toFixed(1)}s
                              </span>
                            </div>
                            <input
                              type="range"
                              min={selectedClip.trimStart + 0.8}
                              max={
                                selectedClip.type === 'photo'
                                  ? Math.max(selectedClip.maxDuration || 600, 600)
                                  : Math.max(selectedClip.maxDuration || selectedClip.duration, selectedClip.trimEnd)
                              }
                              step={0.1}
                              value={selectedClip.trimEnd}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                updateClipTrimRange(selectedClip.id, selectedClip.trimStart, val);
                              }}
                              className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-3">
                            <label className="block">
                              <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                                <span>Cut Start</span>
                                <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">{cutMidStart.toFixed(1)}s</span>
                              </div>
                              <input
                                type="range"
                                min={0.4}
                                max={Math.max(0.8, selectedClip.trimEnd - selectedClip.trimStart - 0.8)}
                                step={0.1}
                                value={cutMidStart}
                                onChange={(e) => setCutMidStart(Number(e.target.value))}
                                className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                              />
                            </label>
                            <label className="block">
                              <div className="flex justify-between text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-1">
                                <span>Cut End</span>
                                <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA]">{cutMidEnd.toFixed(1)}s</span>
                              </div>
                              <input
                                type="range"
                                min={cutMidStart + 0.4}
                                max={Math.max(1.2, selectedClip.trimEnd - selectedClip.trimStart - 0.4)}
                                step={0.1}
                                value={cutMidEnd}
                                onChange={(e) => setCutMidEnd(Number(e.target.value))}
                                className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                              />
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={handleCutMiddle}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 text-white text-xs font-bold transition-all"
                          >
                            <Scissors className="w-3.5 h-3.5" />
                            Remove Middle Section
                          </button>
                        </div>
                      )}
                    </>
                  )
                )}
              </div>
            );
          })()}

          {activeTool === 'crop' && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(['free', '1:1', '4:5', '9:16', '16:9'] as const).map((ratioId) => {
                  const active = (draftCrop.lockedAspect || 'free') === ratioId;
                  return (
                    <button
                      key={ratioId}
                      type="button"
                      onClick={() => {
                        if (ratioId === 'free') {
                          setDraftCrop((prev) => ({ ...prev, lockedAspect: 'free' }));
                          return;
                        }
                        const ratioNum =
                          ratioId === '1:1' ? 1 : ratioId === '4:5' ? 4 / 5 : ratioId === '9:16' ? 9 / 16 : 16 / 9;
                        const canvasRatio = selectedAspect.ratio;
                        let w = 0.85;
                        let h = (w * canvasRatio) / ratioNum;
                        if (h > 0.9) {
                          h = 0.88;
                          w = (h * ratioNum) / canvasRatio;
                        }
                        setDraftCrop((prev) => ({
                          ...prev,
                          lockedAspect: ratioId,
                          x: Math.max(0, (1 - w) / 2),
                          y: Math.max(0, (1 - h) / 2),
                          width: Math.min(1, w),
                          height: Math.min(1, h),
                        }));
                      }}
                      className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border active:scale-95 transition-all ${
                        active
                          ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                          : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                      }`}
                    >
                      {ratioId === 'free' ? 'Free' : ratioId}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <div className="flex justify-between text-[10px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-0.5">
                    <span>Zoom</span>
                    <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA] font-semibold">
                      {(draftCrop.zoom || 1).toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={draftCrop.zoom || 1}
                    onChange={(e) =>
                      setDraftCrop((prev) => ({ ...prev, zoom: Number(e.target.value) }))
                    }
                    className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-[10px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-0.5">
                    <span>Fine Angle</span>
                    <span className="font-mono tabular-nums text-[#1A1C22] dark:text-[#F3F5FA] font-semibold">
                      {Math.round(draftCrop.fineAngle || 0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={draftCrop.fineAngle || 0}
                    onChange={(e) =>
                      setDraftCrop((prev) => ({ ...prev, fineAngle: Number(e.target.value) }))
                    }
                    className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleRotateClip}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[11px] font-semibold text-[#1A1C22] dark:text-[#F3F5FA] active:scale-95 transition-all"
                >
                  <RotateCw className="w-3 h-3" />
                  90° ({selectedClip?.rotation || 0}°)
                </button>
                <button
                  type="button"
                  onClick={() => handleFlipClip('h')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold border active:scale-95 transition-all ${
                    selectedClip?.flipH
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                  }`}
                >
                  <FlipHorizontal className="w-3 h-3" />
                  Flip H
                </button>
                <button
                  type="button"
                  onClick={() => handleFlipClip('v')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold border active:scale-95 transition-all ${
                    selectedClip?.flipV
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                  }`}
                >
                  <FlipVertical className="w-3 h-3" />
                  Flip V
                </button>
                <button
                  type="button"
                  onClick={resetDraftCrop}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[11px] font-semibold text-[#4A4E5C] dark:text-[#A8B0C2] active:scale-95 transition-all"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={applyDraftCrop}
                  className="flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 text-white text-[11px] font-bold ml-auto transition-all"
                >
                  <Check className="w-3 h-3" />
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* INSHOT-STYLE INLINE TEXT INPUT & TOOLBAR BAR (Material 3 Bottom Sheet) */}
      {inlineTextSession && !skipEditMode && !isFullscreen && (
        <div className="shrink-0 bg-[#E3E7F2]/95 dark:bg-[#222836]/95 backdrop-blur-md border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-t-[28px] px-3.5 pt-1 pb-3 space-y-2.5 z-40 transition-colors">
          <div className="flex justify-center pt-1 pb-0.5">
            <span className="w-9 h-1 rounded-full bg-[#737786]/40 dark:bg-[#C8CEE0]/35" />
          </div>
          {/* Expandable Sub-Tray (Unlimited Color Spectrum / 6 Fonts / Text Animations) */}
          {inlineTextSubTab === 'color' && (
            <div className="bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-2xl p-2.5 space-y-2 max-h-[210px] overflow-y-auto studio-scrollbar">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'fill' as const, label: 'Text Fill' },
                  { id: 'border' as const, label: 'Border' },
                  { id: 'bg' as const, label: 'Label BG' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInlineColorTarget(tab.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap active:scale-95 transition-all ${
                      inlineColorTarget === tab.id
                        ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                        : 'bg-[#E3E7F2] dark:bg-[#222836] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <SpectrumColorPicker
                color={
                  inlineColorTarget === 'fill'
                    ? inlineTextSession.draft.color
                    : inlineColorTarget === 'border'
                    ? inlineTextSession.draft.borderColor || '#FF3B5C'
                    : inlineTextSession.draft.bgColor || 'rgba(9,9,11,0.84)'
                }
                recentColors={editorState.recentColors || []}
                onChangeColor={(c) => {
                  if (inlineColorTarget === 'fill') {
                    updateInlineDraft({ color: c });
                  } else if (inlineColorTarget === 'border') {
                    updateInlineDraft({
                      borderColor: c,
                      bgStyle:
                        inlineTextSession.draft.bgStyle === 'none'
                          ? 'outline'
                          : inlineTextSession.draft.bgStyle,
                    });
                  } else {
                    updateInlineDraft({ bgColor: c, bgStyle: 'label' });
                  }
                }}
                onCommitRecent={pushRecentColor}
              />
            </div>
          )}

          {inlineTextSubTab === 'font' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FONT_STYLES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateInlineDraft({ fontStyle: f.id })}
                  className={`px-3.5 py-1.5 rounded-full text-xs border whitespace-nowrap shrink-0 active:scale-95 transition-all ${f.className} ${
                    inlineTextSession.draft.fontStyle === f.id
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {inlineTextSubTab === 'anim' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {TEXT_ANIMATIONS.map((an) => (
                <button
                  key={an.id}
                  type="button"
                  onClick={() => updateInlineDraft({ textAnim: an.id })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 active:scale-95 transition-all ${
                    (inlineTextSession.draft.textAnim || 'none') === an.id
                      ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 border-[#D91B42] dark:border-[#FF4D6D] text-[#7B0A23] dark:text-[#FFD9E0]'
                      : 'bg-[#F1F3FA] dark:bg-[#141821] border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#1A1C22] dark:text-[#F3F5FA]'
                  }`}
                >
                  {an.label}
                </button>
              ))}
            </div>
          )}

          {/* Row 1: Pill Text Input Field + Clear (×) Button */}
          <div className="relative flex items-center bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/25 dark:border-[#C8CEE0]/15 rounded-full px-4 py-2">
            <input
              ref={inlineInputRef}
              type="text"
              value={inlineTextSession.draft.text}
              onChange={(e) => updateInlineDraft({ text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmInlineText();
                if (e.key === 'Escape') cancelInlineText();
              }}
              placeholder="Type text..."
              className="flex-1 bg-transparent text-sm text-[#1A1C22] dark:text-[#F3F5FA] placeholder:text-[#757988] dark:placeholder:text-[#788296] focus:outline-none pr-6"
            />
            {inlineTextSession.draft.text.length > 0 && (
              <button
                type="button"
                aria-label="Clear text"
                onClick={() => {
                  updateInlineDraft({ text: '' });
                  inlineInputRef.current?.focus();
                }}
                className="w-5 h-5 rounded-full bg-zinc-500 hover:bg-zinc-600 text-white flex items-center justify-center shrink-0"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
              </button>
            )}
          </div>

          {/* Row 2: Quick Format Icon Bar */}
          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={cancelInlineText}
              aria-label="Cancel or discard text"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setInlineTextSubTab('none');
                inlineInputRef.current?.focus();
              }}
              aria-label="Focus keyboard input"
              className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all ${
                inlineTextSubTab === 'none'
                  ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 text-[#7B0A23] dark:text-[#FFD9E0]'
                  : 'text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Keyboard className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={cycleInlineTextStyle}
              aria-label="Cycle text style"
              title={`Style: ${
                TEXT_BG_STYLES.find((b) => b.id === inlineTextSession.draft.bgStyle)?.label || 'Plain'
              }`}
              className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all ${
                inlineTextSession.draft.bgStyle !== 'none'
                  ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 text-[#7B0A23] dark:text-[#FFD9E0]'
                  : 'text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <span className="w-[22px] h-[22px] rounded-md border border-current flex items-center justify-center text-xs font-extrabold leading-none">
                A
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInlineTextSubTab((prev) => (prev === 'color' ? 'none' : 'color'))}
              aria-label="Open color wheel picker"
              className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all ${
                inlineTextSubTab === 'color' ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22' : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <RainbowWheelIcon size={20} />
            </button>

            <button
              type="button"
              onClick={() => setInlineTextSubTab((prev) => (prev === 'font' ? 'none' : 'font'))}
              aria-label="Select font style"
              className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold active:scale-95 transition-all ${
                inlineTextSubTab === 'font'
                  ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 text-[#7B0A23] dark:text-[#FFD9E0]'
                  : 'text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              Aa
            </button>

            <button
              type="button"
              onClick={cycleInlineTextAlign}
              aria-label="Cycle text alignment"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
            >
              {inlineTextSession.draft.align === 'left' ? (
                <AlignLeft className="w-[18px] h-[18px]" />
              ) : inlineTextSession.draft.align === 'right' ? (
                <AlignRight className="w-[18px] h-[18px]" />
              ) : (
                <AlignCenter className="w-[18px] h-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setInlineTextSubTab((prev) => (prev === 'anim' ? 'none' : 'anim'))}
              aria-label="Text animation effect"
              className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all ${
                inlineTextSubTab === 'anim' ||
                (inlineTextSession.draft.textAnim && inlineTextSession.draft.textAnim !== 'none')
                  ? 'bg-[#FFD9E0] dark:bg-[#FF4D6D]/22 text-[#7B0A23] dark:text-[#FFD9E0]'
                  : 'text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={confirmInlineText}
              aria-label="Apply text"
              className="w-9 h-9 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow transition-all"
            >
              <Check className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      )}

      {/* 4. BOTTOM-MOST ROW: Fixed Red + Add Media Button (Left) + Horizontal Scrollable Tool Icons (Right) */}
      {!isFullscreen && !inlineTextSession && (
        <div className="shrink-0 bg-[#F1F3FA]/95 dark:bg-[#141821]/95 backdrop-blur-md border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 py-1.5 pl-3 flex items-center gap-2.5 transition-colors">
          <button
            type="button"
            onClick={() => mediaInputRef.current?.click()}
            aria-label="Add photo or video clip"
            className="w-11 h-11 shrink-0 rounded-2xl bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(255,77,109,0.35)] transition-transform active:scale-95"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>

          {!skipEditMode ? (
            <div className="flex-1 min-w-0 flex items-center pr-2 overflow-x-auto no-scrollbar gap-1.5">
              {tools.map((tool) => {
                const active =
                  tool.id === 'audio'
                    ? showMusicStoreModal
                    : tool.id === 'sticker'
                    ? showStickerStoreModal
                    : tool.id === 'frames'
                    ? showFrameStoreModal
                    : tool.id === 'photos'
                    ? showPhotoStoreModal
                    : activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      if (tool.id === 'split') {
                        handleSplitSelectedAtPlayhead();
                        return;
                      }
                      if (tool.id === 'text') {
                        openInlineTextEditor();
                        return;
                      }
                      if (tool.id === 'audio') {
                        setActiveTool(null);
                        setSelectedAudioCategory(null);
                        setAudioSearch('');
                        setShowMusicStoreModal(true);
                        return;
                      }
                      if (tool.id === 'sticker') {
                        setActiveTool(null);
                        setShowStickerStoreModal(true);
                        return;
                      }
                      if (tool.id === 'frames') {
                        setActiveTool(null);
                        setShowFrameStoreModal(true);
                        return;
                      }
                      if (tool.id === 'photos') {
                        setActiveTool(null);
                        setShowPhotoStoreModal(true);
                        return;
                      }
                      if (tool.id === 'blur') {
                        if (activeTool === 'blur') {
                          setActiveTool(null);
                          return;
                        }
                        setActiveTool('blur');
                        if (effectiveBlurSegments.length === 0) {
                          addBlurSegment('square');
                        } else {
                          const activeAtPlayhead =
                            effectiveBlurSegments.find(
                              (b) => currentTime >= (b.startTime ?? 0) && currentTime <= (b.endTime ?? totalDuration)
                            ) || effectiveBlurSegments[effectiveBlurSegments.length - 1];
                          if (activeAtPlayhead) {
                            setSelectedOverlayId(activeAtPlayhead.id);
                            setSelectedLayer({ kind: 'blur', id: activeAtPlayhead.id });
                          }
                        }
                        return;
                      }
                      if (tool.id === 'crop') {
                        setDraftCrop(selectedClip?.crop ? { ...selectedClip.crop } : { ...DEFAULT_CROP });
                      }
                      setActiveTool((prev) => (prev === tool.id ? null : tool.id));
                    }}
                    className={`toolbar-icon-btn min-w-[62px] flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl active:scale-95 transition-all shrink-0 ${
                      active
                        ? 'bg-gradient-to-br from-[#EC4899] to-[#8B5CF6] border border-white text-white shadow-[0_0_14px_rgba(236,72,153,0.55)]'
                        : 'bg-gradient-to-br from-[#EC4899]/35 via-[#A855F7]/30 to-[#8B5CF6]/35 border border-[#EC4899]/80 text-white shadow-[0_0_12px_rgba(236,72,153,0.35)] hover:brightness-110'
                    }`}
                  >
                    {tool.icon}
                    <span className="text-[10px] mt-1 whitespace-nowrap font-extrabold text-white">
                      {tool.label}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 px-2 text-xs text-[#4A4E5C] dark:text-[#A8B0C2] truncate">
              Skip Edit active · Tap Post above to publish
            </div>
          )}
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toastMsg && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-[#E3E7F2]/95 dark:bg-[#222836]/95 backdrop-blur-md border border-[#737786]/25 dark:border-[#C8CEE0]/15 text-[#1A1C22] dark:text-[#F3F5FA] text-xs font-semibold px-4 py-2 rounded-full shadow-xl z-50 whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* DEDICATED MUSIC STORE MODAL (Material 3 Bottom Sheet with Drag Handle) */}
      {showMusicStoreModal && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-end justify-center z-50">
          <div className="w-full h-[86%] bg-[#F1F3FA] dark:bg-[#141821] border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-t-[28px] flex flex-col overflow-hidden shadow-2xl text-[#1A1C22] dark:text-[#F3F5FA]">
            <div className="flex justify-center pt-2 pb-1 shrink-0">
              <span className="w-9 h-1 rounded-full bg-[#737786]/40 dark:bg-[#C8CEE0]/35" />
            </div>
            {/* Modal Header */}
            <div className="px-4 pt-1 pb-3 border-b border-[#737786]/15 dark:border-[#C8CEE0]/12 flex items-center gap-2.5 shrink-0">
              {selectedAudioCategory ? (
                <button
                  type="button"
                  onClick={() => {
                    stopPreviewAudio();
                    setSelectedAudioCategory(null);
                    setAudioSearch('');
                  }}
                  aria-label="Back to music categories"
                  className="w-8 h-8 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 flex items-center justify-center hover:brightness-95 dark:hover:brightness-110 active:scale-95 transition-all shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-[#D91B42] dark:bg-[#FF4D6D] text-white flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-extrabold leading-tight truncate">
                  {selectedAudioCategory
                    ? MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory)?.title
                    : 'Music Store'}
                </div>
                <div className="text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] truncate">
                  {selectedAudioCategory
                    ? 'Tap Play to preview or Use to add to timeline'
                    : 'Choose a language, vibe or upload from phone'}
                </div>
              </div>

              <button
                type="button"
                aria-label="Close music store"
                onClick={() => {
                  stopPreviewAudio();
                  setShowMusicStoreModal(false);
                }}
                className="w-8 h-8 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 flex items-center justify-center hover:brightness-95 dark:hover:brightness-110 active:scale-95 transition-all shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Material 3 Pill Search Bar */}
            <div className="px-4 pt-3 shrink-0">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#757988] dark:text-[#788296] absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={audioSearch}
                  onChange={(e) => setAudioSearch(e.target.value)}
                  placeholder={
                    selectedAudioCategory
                      ? `Search singer, actor, mood in ${MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory)?.title || 'box'}...`
                      : 'Search song, actor, singer, Ghazal, Naat, sad...'
                  }
                  className="w-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-full pl-10 pr-8 py-2 text-xs text-[#1A1C22] dark:text-[#F3F5FA] placeholder:text-[#757988] dark:placeholder:text-[#788296] focus:outline-none focus:border-[#D91B42] dark:focus:border-[#FF4D6D]"
                />
                {audioSearch && (
                  <button
                    type="button"
                    onClick={() => setAudioSearch('')}
                    aria-label="Clear audio search"
                    className="absolute right-3 text-[#4A4E5C] dark:text-[#A8B0C2] hover:opacity-80"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Body: Screen 1 Boxes Grid OR Screen 2 Track List */}
            {(() => {
              const renderCategoryIcon = (catId: MusicStoreCategoryId, color: string) => {
                if (catId === 'trending') return <TrendingUp className="w-4 h-4" style={{ color }} />;
                if (catId === 'latest') return <Sparkles className="w-4 h-4" style={{ color }} />;
                if (catId === 'hindi') return <Music className="w-4 h-4" style={{ color }} />;
                if (catId === 'bhojpuri') return <Flame className="w-4 h-4" style={{ color }} />;
                if (catId === 'qawwali') return <Disc3 className="w-4 h-4" style={{ color }} />;
                if (catId === 'naat') return <Moon className="w-4 h-4" style={{ color }} />;
                if (catId === 'punjabi') return <Headset className="w-4 h-4" style={{ color }} />;
                if (catId === 'english') return <Globe className="w-4 h-4" style={{ color }} />;
                return <MessageSquare className="w-4 h-4" style={{ color }} />;
              };

              const q = audioSearch.trim();
              const showSearchList = Boolean(selectedAudioCategory) || q.length > 0;

              if (!showSearchList) {
                return (
                  <div className="flex-1 overflow-y-auto studio-scrollbar p-4">
                    <div className="grid grid-cols-2 gap-2.5">
                      {MUSIC_STORE_CATEGORIES.map((cat) => {
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              stopPreviewAudio();
                              setSelectedAudioCategory(cat.id);
                              setAudioSearch('');
                              setShortsPage(1);
                              setFullSongsPage(1);
                            }}
                            style={{
                              borderColor: `${cat.accent}55`,
                            }}
                            className="text-left p-3 rounded-2xl border bg-white dark:bg-[#161B26] shadow-sm transition-transform active:scale-[0.98] hover:brightness-105"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span
                                className="w-8 h-8 rounded-xl flex items-center justify-center border"
                                style={{
                                  backgroundColor: `${cat.accent}22`,
                                  borderColor: `${cat.accent}55`,
                                }}
                              >
                                {renderCategoryIcon(cat.id, cat.accent)}
                              </span>
                              <span
                                className="text-[10px] font-bold"
                                style={{ color: cat.accent }}
                              >
                                Shorts · Full
                              </span>
                            </div>
                            <div className="text-[13px] font-extrabold text-[#111827] dark:text-white leading-tight">
                              {cat.title}
                            </div>
                            <div className="text-[10px] text-[#6B7280] dark:text-zinc-400 leading-snug mt-0.5 line-clamp-2">
                              {cat.subtitle}
                            </div>
                          </button>
                        );
                      })}

                      {/* 8th Box: Upload Music from Phone */}
                      <button
                        type="button"
                        onClick={() => audioInputRef.current?.click()}
                        className="text-left p-3 rounded-2xl border border-dashed border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/35 transition-transform active:scale-[0.98] hover:brightness-105"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-500">
                            <Upload className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] font-bold text-emerald-500">MP3 / M4A</span>
                        </div>
                        <div className="text-[13px] font-extrabold text-[#111827] dark:text-white leading-tight">
                          Upload Music
                        </div>
                        <div className="text-[10px] text-[#6B7280] dark:text-zinc-400 leading-snug mt-0.5 line-clamp-2">
                          Pick song directly from phone storage
                        </div>
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div className="flex-1 min-h-0 flex flex-col">
                  {/* Material 3 Segmented Pill Switcher: Shorts vs Full Song */}
                  <div className="px-4 pt-2.5 pb-1 shrink-0">
                    <div className="flex items-center gap-1 p-1 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14">
                      <button
                        type="button"
                        onClick={() => {
                          if (audioMode === 'shorts') return;
                          stopPreviewAudio();
                          setAudioMode('shorts');
                        }}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-full text-xs font-extrabold transition-all active:scale-95 ${
                          audioMode === 'shorts'
                            ? 'bg-[#D91B42] dark:bg-[#FF4D6D] text-white shadow'
                            : 'text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Shorts</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            audioMode === 'shorts'
                              ? 'text-white/85'
                              : 'text-[#757988] dark:text-[#788296]'
                          }`}
                        >
                          15s-1m
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (audioMode === 'full') return;
                          stopPreviewAudio();
                          setAudioMode('full');
                        }}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-full text-xs font-extrabold transition-all active:scale-95 ${
                          audioMode === 'full'
                            ? 'bg-[#D91B42] dark:bg-[#FF4D6D] text-white shadow'
                            : 'text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        <Music className="w-3.5 h-3.5" />
                        <span>Full Song</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            audioMode === 'full'
                              ? 'text-white/85'
                              : 'text-[#757988] dark:text-[#788296]'
                          }`}
                        >
                          Complete
                        </span>
                      </button>
                    </div>
                  </div>

                  {(() => {
                    const isTabLoading = audioMode === 'shorts' ? isLoadingShorts : isLoadingFullSongs;
                    const activeData = audioMode === 'shorts' ? shortsList : fullSongsList;
                    const isTabLoadingMore = audioMode === 'shorts' ? shortsLoadingMore : fullSongsLoadingMore;

                    if (isTabLoading) {
                      return (
                        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
                          <Loader2 className="w-8 h-8 animate-spin text-[#D91B42] dark:text-[#FF4D6D]" />
                          <div className="text-xs font-semibold text-[#4A4E5C] dark:text-[#A8B0C2]">
                            {audioMode === 'full'
                              ? q
                                ? `Loading full-length songs for "${q}"...`
                                : `Loading complete ${MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory)?.title || ''} songs...`
                              : q
                              ? `Searching short hooks for "${q}"...`
                              : `Loading short ${MUSIC_STORE_CATEGORIES.find((c) => c.id === selectedAudioCategory)?.title || ''} clips...`}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={audioMode === 'shorts' ? 'shorts-list-scroll' : 'full-songs-list-scroll'}
                        className="flex-1 overflow-y-auto studio-scrollbar p-4 space-y-2"
                        onScroll={(e) => {
                          const el = e.currentTarget;
                          if (el.scrollHeight - el.scrollTop - el.clientHeight < 90) {
                            if (audioMode === 'shorts') {
                              loadMoreShorts();
                            } else {
                              loadMoreFullSongs();
                            }
                          }
                        }}
                      >
                        {musicFetchOffline && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[11px] font-semibold text-[#4A4E5C] dark:text-[#A8B0C2]">
                            <WifiOff className="w-3.5 h-3.5 shrink-0" />
                            <span>Offline mode · Showing built-in sample tracks</span>
                          </div>
                        )}

                        {activeData.length === 0 ? (
                          <div className="text-center py-8 text-xs text-[#6B7280] dark:text-zinc-500">
                            No live tracks found for "{audioSearch}". Try another song, singer, Naat, or Qawwali.
                          </div>
                        ) : (
                          <>
                            {activeData.map((trk) => {
                              const isApplied = editorState.audioTrack?.id === trk.id;
                              const isPreviewing = previewTrackId === trk.id;
                              const accent = trk.accent || '#FF3B5C';
                              const isFull = trk.mode === 'full' || trk.isShort === false;
                              const resolvedDurSec = isFull
                                ? Math.max(60, Math.round(Number(trk.duration) || 240))
                                : getShortClipDuration(trk.id, trk.duration);
                              const durationText = formatDurationMMSS(resolvedDurSec);
                              const totalDur = previewDurationSec || resolvedDurSec;
                              const timerText = isPreviewing
                                ? `${formatDurationMMSS(previewElapsedSec)} / ${formatDurationMMSS(totalDur)}`
                                : durationText;
                              const progressPct = isPreviewing
                                ? Math.min(100, Math.max(0, (previewElapsedSec / Math.max(1, totalDur)) * 100))
                                : 0;
                              return (
                                <div
                                  key={trk.id}
                                  className={`relative overflow-hidden rounded-xl border transition-colors ${
                                    isApplied
                                      ? 'bg-[#FF3B5C]/10 border-[#FF3B5C]'
                                      : isPreviewing
                                      ? 'bg-white dark:bg-[#192030] border-[#FF3B5C]/50 shadow-xs'
                                      : 'bg-white dark:bg-[#161B26] border-[#E6E8F0] dark:border-white/10 shadow-xs'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 p-2.5">
                                    {trk.artworkUrl100 ? (
                                      <img
                                        src={trk.artworkUrl100}
                                        alt={trk.title}
                                        className="w-10 h-10 rounded-lg object-cover border border-[#737786]/20 dark:border-white/15 shrink-0 bg-[#1E2430]"
                                      />
                                    ) : (
                                      <div
                                        className="w-10 h-10 rounded-lg flex items-center justify-center border shrink-0"
                                        style={{
                                          backgroundColor: `${accent}22`,
                                          borderColor: `${accent}55`,
                                        }}
                                      >
                                        {renderCategoryIcon(
                                          trk.categoryId || selectedAudioCategory || 'hindi',
                                          accent
                                        )}
                                      </div>
                                    )}

                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="text-[13px] font-bold text-[#111827] dark:text-white truncate">
                                          {trk.title}
                                        </span>
                                        <span
                                          className={`shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-wide ${
                                            isFull
                                              ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                                              : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                          }`}
                                        >
                                          {isFull ? 'FULL' : 'SHORT'}
                                        </span>
                                      </div>
                                      <div className="text-[10px] text-[#6B7280] dark:text-zinc-400 truncate">
                                        {trk.artist}
                                        {trk.tag ? ` · ${trk.tag}` : ''}
                                      </div>
                                    </div>

                                    <span
                                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tabular-nums border ${
                                        isPreviewing
                                          ? 'bg-[#FF3B5C]/15 border-[#FF3B5C]/50 text-[#D91B42] dark:text-[#FF8DA1]'
                                          : 'bg-[#F1F3F9] dark:bg-[#1F2636] border-[#D5DAE6] dark:border-white/10 text-[#4A4E5C] dark:text-zinc-300'
                                      }`}
                                    >
                                      {timerText}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => togglePreviewTrack(trk)}
                                      aria-label={isPreviewing ? 'Pause preview' : 'Play preview'}
                                      style={
                                        isPreviewing
                                          ? { borderColor: accent, backgroundColor: `${accent}24` }
                                          : undefined
                                      }
                                      className="w-8 h-8 rounded-full bg-[#F1F3F9] dark:bg-[#1F2636] border border-[#D5DAE6] dark:border-white/10 flex items-center justify-center text-[#111827] dark:text-white hover:opacity-80 shrink-0"
                                    >
                                      {isPreviewing ? (
                                        <Pause className="w-3.5 h-3.5 fill-current" />
                                      ) : (
                                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => applyStoreTrack(trk)}
                                      className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-all shrink-0 ${
                                        isApplied
                                          ? 'bg-emerald-500 text-white shadow'
                                          : 'bg-[#FF3B5C] hover:bg-rose-500 text-white shadow'
                                      }`}
                                    >
                                      {isApplied ? 'Using' : 'Use'}
                                    </button>
                                  </div>

                                  {isPreviewing && (
                                    <div className="h-[3px] w-full bg-[#E3E7F2] dark:bg-[#222836]">
                                      <div
                                        className="h-full transition-all duration-300 ease-linear"
                                        style={{
                                          width: `${progressPct}%`,
                                          backgroundColor: accent,
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {isTabLoadingMore && (
                              <div className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-[#4A4E5C] dark:text-[#A8B0C2]">
                                <Loader2 className="w-4 h-4 animate-spin text-[#D91B42] dark:text-[#FF4D6D]" />
                                <span>
                                  {audioMode === 'full' ? 'Loading more full songs...' : 'Loading more short clips...'}
                                </span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* LIVE STICKER & GIF DRAWER (Sleek #1C1C1E Bottom Sheet · 4-Col #2A2A2D Grid · Instant Live Search & Infinite Scroll) */}
      {showStickerStoreModal && (
        <div
          onClick={() => setShowStickerStoreModal(false)}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-end justify-center z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[84%] bg-[#1C1C1E] border-t border-[#2C2C2E] rounded-t-[28px] flex flex-col overflow-hidden shadow-2xl text-white"
          >
            {/* Top Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1.5 shrink-0">
              <span className="w-10 h-1 rounded-full bg-[#48484A]" />
            </div>

            {/* Prominent Rounded Search Bar + Photo + Close */}
            <div className="px-3.5 pt-0.5 pb-2 shrink-0 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 flex items-center bg-[#2C2C2E] border border-[#3A3A3C] focus-within:border-[#EC4899] rounded-full px-3.5 py-2.5 transition-colors">
                  <Search className="w-4 h-4 text-[#A1A1AA] shrink-0 mr-2" />
                  <input
                    type="text"
                    value={stickerSearch}
                    onChange={(e) => setStickerSearch(e.target.value)}
                    placeholder="Search GIFs & Stickers..."
                    aria-label="Search GIFs and Stickers"
                    className="w-full bg-transparent text-[13px] text-white placeholder:text-[#8E8E93] focus:outline-none"
                  />
                  {stickerSearch && (
                    <button
                      type="button"
                      onClick={() => setStickerSearch('')}
                      aria-label="Clear sticker search"
                      className="w-5 h-5 rounded-full bg-[#3A3A3C] text-white flex items-center justify-center hover:bg-[#48484A] ml-1 shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  title="Upload Photo or PNG sticker from device"
                  onClick={() => customStickerInputRef.current?.click()}
                  className="h-9 px-3 rounded-full bg-[#2A2A2D] border border-[#3A3A3C] text-[#F5C451] text-[12px] font-semibold flex items-center gap-1 shrink-0 hover:bg-[#35353A] active:scale-95 transition-all"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Photo</span>
                </button>

                <button
                  type="button"
                  aria-label="Close sticker drawer"
                  onClick={() => setShowStickerStoreModal(false)}
                  className="w-9 h-9 rounded-full bg-[#2A2A2D] text-[#D1D1D6] flex items-center justify-center hover:bg-[#35353A] active:scale-95 transition-all shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Filter Mode & Keyword Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {STICKER_BOTTOM_PACKS.map((pack) => {
                  const active =
                    stickerDrawerMode !== '3d' &&
                    ((stickerSearch.trim().toLowerCase() === pack.query.toLowerCase()) ||
                      (!stickerSearch.trim() && activeStickerPackId === pack.id));
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => {
                        if (stickerDrawerMode === '3d') setStickerDrawerMode('stickers');
                        setActiveStickerPackId(pack.id);
                        setStickerPackQuery(pack.query);
                        setStickerSectionLabel(pack.label);
                        setStickerSearch(pack.id === 'trending' ? '' : pack.query);
                        setStickerCategory(pack.emojiCat);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 border transition-all ${
                        active
                          ? 'bg-[#EC4899]/25 border-[#EC4899] text-white'
                          : 'bg-[#2A2A2D] border-[#3A3A3C] text-[#D1D1D6] hover:bg-[#35353A]'
                      }`}
                    >
                      <span>{pack.emoji}</span>
                      <span>{pack.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setStickerDrawerMode((m) => (m === '3d' ? 'stickers' : '3d'));
                    setStickerCategory('all');
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-all ${
                    stickerDrawerMode === '3d'
                      ? 'bg-[#EC4899]/25 border-[#EC4899] text-white'
                      : 'bg-[#2A2A2D] border-[#3A3A3C] text-[#D1D1D6] hover:bg-[#35353A]'
                  }`}
                >
                  ✨ 3D Emoji
                </button>
              </div>
            </div>

            {/* 4-Column Square Grid (#2A2A2D Rounded Tiles + Continuous Infinite Scroll) */}
            <div
              ref={stickerGridRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.scrollTop + el.clientHeight >= el.scrollHeight - 180) {
                  if (stickerDrawerMode === '3d' || liveStickerFallback) {
                    loadMoreStickers();
                  } else if (liveStickerHasMore && !liveLoadingRef.current) {
                    loadLiveStickers(false);
                  }
                }
              }}
              className="flex-1 overflow-y-auto studio-scrollbar px-3 pb-4"
            >
              <div className="flex items-center justify-between px-0.5 pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
                  {stickerSectionLabel}
                </span>
                <span className="text-[10px] font-semibold text-[#8E8E93]">Tap to place</span>
              </div>
              {stickerDrawerMode !== '3d' && !liveStickerFallback ? (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {liveStickers.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        title={item.title}
                        onClick={() => addImageSticker(item.originalUrl, item.title)}
                        className="drawer-sticker-item aspect-square rounded-xl bg-[#2A2A2D] hover:bg-[#343438] p-2 flex items-center justify-center overflow-hidden border border-white/5 active:scale-95"
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain pointer-events-none"
                        />
                      </button>
                    ))}
                  </div>
                  <div
                    ref={stickerSentinelRef}
                    className="py-3.5 flex items-center justify-center gap-2 text-[12px] text-[#8E8E93]"
                  >
                    {liveStickerLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#EC4899]" />
                        <span>Loading more GIFs & Stickers...</span>
                      </>
                    ) : liveStickerHasMore ? (
                      'Scroll down for more...'
                    ) : liveStickers.length > 0 ? (
                      'End of results'
                    ) : (
                      'Searching animated stickers...'
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {displayed3DEmojis.map((item) => {
                      const isBroken = broken3dUrls[item.url];
                      return (
                        <button
                          key={item.keyId}
                          type="button"
                          title={item.label}
                          onClick={() => {
                            if (!isBroken) {
                              addImageSticker(item.url, item.label);
                            } else {
                              addSticker(item.emoji, 'gold');
                            }
                          }}
                          className="drawer-emoji-3d aspect-square rounded-xl bg-[#2A2A2D] hover:bg-[#343438] flex items-center justify-center p-2 border border-white/5 active:scale-95"
                        >
                          {!isBroken ? (
                            <img
                              src={item.url}
                              alt={item.label}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBroken3dUrls((prev) =>
                                  prev[item.url] ? prev : { ...prev, [item.url]: true }
                                )
                              }
                              className="w-full h-full object-contain pointer-events-none"
                            />
                          ) : (
                            <span className="sticker-3d-glyph text-[30px] leading-none">
                              {item.emoji}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="py-3.5 text-center">
                    <button
                      type="button"
                      onClick={loadMoreStickers}
                      className="text-[12px] text-[#8E8E93] hover:text-white"
                    >
                      {stickerLoadingMore ? 'Loading more...' : 'Scroll for more...'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ANIMATED FRAMES DRAWER MODAL (#1C1C1E Dark Mode + 5 Categories + Infinite Scroll) */}
      {showFrameStoreModal && (
        <div
          onClick={() => setShowFrameStoreModal(false)}
          className="absolute inset-0 bg-black/70 backdrop-blur-[2px] flex items-end justify-center z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[82%] bg-[#1C1C1E] border-t border-white/10 rounded-t-[24px] flex flex-col overflow-hidden shadow-2xl text-white"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1 rounded-full bg-[#48484A]" />
            </div>

            {/* Header */}
            <div className="px-3.5 pt-1 pb-2.5 border-b border-white/10 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center shrink-0">
                    <Frame className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">Animated Frames</h3>
                    <p className="text-[10.5px] text-[#8E8E93] truncate">
                      Tap any border to add as a timeline layer
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {effectiveFrameSegments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditorState((prev) => ({ ...prev, frameSegments: [] }));
                        setSelectedLayer((prev) => (prev?.kind === 'frame' ? null : prev));
                        setShowFrameStoreModal(false);
                        showToast('Removed all frames');
                      }}
                      className="h-8 px-2.5 rounded-full bg-rose-500/20 border border-rose-500/50 text-rose-300 text-[11px] font-bold hover:bg-rose-500/30 active:scale-95 transition-all"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Close frames drawer"
                    onClick={() => setShowFrameStoreModal(false)}
                    className="w-8 h-8 rounded-full bg-[#2A2A2D] text-[#D1D1D6] flex items-center justify-center hover:bg-[#35353A] active:scale-95 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 5 Category Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {FRAME_CATEGORIES.map((cat) => {
                  const isActive = frameCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setFrameCategory(cat.id);
                        setFramePage(1);
                      }}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 border transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-500/30 to-rose-500/30 border-amber-400 text-white'
                          : 'bg-[#2A2A2D] border-[#3A3A3C] text-[#D1D1D6] hover:bg-[#35353A]'
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Column Live Animated Preview Grid + Infinite Scroll */}
            <div
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.scrollTop + el.clientHeight >= el.scrollHeight - 160) {
                  loadMoreFrames();
                }
              }}
              className="flex-1 overflow-y-auto studio-scrollbar px-3 pt-3 pb-4"
            >
              <div className="grid grid-cols-3 gap-2.5">
                {displayedFramePresets.map((preset) => (
                  <FrameThumbnailCard
                    key={preset.id}
                    preset={preset}
                    isApplied={activeStageFrameSeg?.frame.id === preset.id}
                    onSelect={addFrameSegment}
                  />
                ))}
              </div>

              <div className="py-4 text-center">
                <button
                  type="button"
                  onClick={loadMoreFrames}
                  className="text-[12px] text-[#8E8E93] hover:text-white inline-flex items-center gap-1.5"
                >
                  {frameLoadingMore ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                      <span>Loading more animated frames...</span>
                    </>
                  ) : (
                    'Scroll down for more frames...'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HD PHOTO GALLERY & STUDIO BROWSER BOTTOM SHEET */}
      {showPhotoStoreModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-end justify-center z-50">
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-[84%] max-h-[84vh] bg-[#1C1C1E] border-t border-white/10 rounded-t-[26px] shadow-2xl flex flex-col overflow-hidden text-white"
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-2 pb-1 shrink-0">
              <span className="w-9 h-1 rounded-full bg-white/25" />
            </div>

            {/* Header + Search + Category Filter Tabs */}
            <div className="px-4 pt-1 pb-2.5 border-b border-white/10 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-lg">🖼️</span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold tracking-tight text-white truncate">
                      HD Photo Studio
                    </h2>
                    <p className="text-[11px] text-[#8E8E93] truncate">
                      20,000+ unique HD photos · {photoItems.length} loaded · Tap to preview
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close HD photo gallery"
                  onClick={() => setShowPhotoStoreModal(false)}
                  className="w-8 h-8 rounded-full bg-[#2A2A2D] text-[#D1D1D6] flex items-center justify-center hover:bg-[#35353A] active:scale-95 transition-all shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#8E8E93] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={photoSearch}
                  onChange={(e) => setPhotoSearch(e.target.value)}
                  placeholder="Search Bollywood, Hollywood, Taj Mahal, Nature, Cars..."
                  className="w-full h-9 pl-9 pr-9 rounded-xl bg-[#2A2A2D] border border-[#3A3A3C] text-xs text-white placeholder-[#8E8E93] focus:outline-none focus:border-pink-400"
                />
                {photoSearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setPhotoSearch('')}
                    className="absolute right-2.5 w-5 h-5 rounded-full bg-white/10 text-white/80 flex items-center justify-center hover:bg-white/20"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Scrollable Category Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {PHOTO_CATEGORIES.map((cat) => {
                  const isActive = photoCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setPhotoCategory(cat.id);
                        setPhotoPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-[#EC4899]/30 to-[#8B5CF6]/30 border-pink-400 text-white'
                          : 'bg-[#2A2A2D] border-[#3A3A3C] text-[#D1D1D6] hover:bg-[#35353A]'
                      }`}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Column HD Photo Grid + Infinite Scroll */}
            <div
              ref={photoGridRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.scrollTop + el.clientHeight >= el.scrollHeight - 260) {
                  loadHdPhotos(false);
                }
              }}
              className="flex-1 overflow-y-auto studio-scrollbar px-3 pt-3 pb-5"
            >
              {photoLoading && photoItems.length === 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="aspect-[3/4] rounded-xl bg-[#2A2A2D] animate-pulse"
                    />
                  ))}
                </div>
              ) : photoItems.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-3">
                  <div className="text-3xl">🔍</div>
                  <p className="text-sm font-semibold text-white">
                    No matching HD photos found for &ldquo;{photoSearch}&rdquo;
                  </p>
                  <p className="text-xs text-[#8E8E93]">
                    Try another keyword like Bollywood, Taj Mahal, Nature, Cars, or Flowers.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPhotoSearch('')}
                    className="px-4 py-2 rounded-xl bg-pink-500/20 border border-pink-400/50 text-xs font-semibold text-pink-200 hover:bg-pink-500/30"
                  >
                    Reset Search
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {photoItems.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setPreviewPhoto(photo)}
                      className="group relative aspect-[3/4] rounded-xl overflow-hidden bg-[#2A2A2D] border border-white/10 hover:border-pink-400/70 active:scale-[0.97] transition-all text-left"
                    >
                      <img
                        src={photo.thumbUrl}
                        alt={photo.title}
                        loading="lazy"
                        crossOrigin="anonymous"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fb) {
                            target.dataset.fb = '1';
                            target.src = SAMPLE_IMAGES.lake;
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
                        <div className="text-[10px] font-semibold text-white/95 truncate">
                          {photo.title}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Infinite Scroll Footer */}
              {photoItems.length > 0 && (
                <div className="py-4 text-center">
                  <button
                    type="button"
                    onClick={() => loadHdPhotos(false)}
                    disabled={photoLoadingMore || !photoHasMore}
                    className="text-[12px] text-[#8E8E93] hover:text-white inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {photoLoadingMore ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-pink-400" />
                        <span>Loading fresh unique HD photos...</span>
                      </>
                    ) : photoHasMore ? (
                      'Scroll down for more unique HD photos...'
                    ) : (
                      'All matching HD photos loaded'
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULL-SIZE HD PHOTO LIGHTBOX PREVIEW MODAL */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 text-white"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-3 pt-1"
          >
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">
                {previewPhoto.title}
              </h3>
              <p className="text-[11px] text-[#A1A1AA] truncate">
                {previewPhoto.width} × {previewPhoto.height} · HD Photo
              </p>
            </div>
            <button
              type="button"
              aria-label="Close full-size preview"
              onClick={() => setPreviewPhoto(null)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center active:scale-95 transition-all shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Natural Aspect Ratio Photo */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 min-h-0 flex items-center justify-center py-3"
          >
            <img
              src={previewPhoto.hdUrl}
              alt={previewPhoto.title}
              crossOrigin="anonymous"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fb) {
                  target.dataset.fb = '1';
                  target.src = SAMPLE_IMAGES.lake;
                }
              }}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl shadow-2xl border border-white/10"
            />
          </div>

          {/* Bottom Prominent Action Buttons */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md mx-auto grid grid-cols-2 gap-3 pb-2"
          >
            <button
              type="button"
              onClick={() => handleEditHdPhoto(previewPhoto)}
              className="h-12 rounded-2xl bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] hover:brightness-110 active:scale-[0.98] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-pink-500/25 transition-all"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              disabled={isDownloadingHdPhoto}
              onClick={() => handleDownloadHdPhoto(previewPhoto)}
              className="h-12 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:brightness-110 active:scale-[0.98] disabled:opacity-70 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all"
            >
              {isDownloadingHdPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download HD</span>
            </button>
          </div>
        </div>
      )}

      {/* HELP / TIPS MODAL (Material 3 Bottom Sheet) */}
      {showTipsModal && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex items-end justify-center p-0 z-50">
          <div className="w-full bg-[#E3E7F2] dark:bg-[#222836] border-t border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-t-[28px] px-5 pt-2 pb-7 space-y-3 shadow-2xl text-[#1A1C22] dark:text-[#F3F5FA]">
            <div className="flex justify-center pt-1 pb-1">
              <span className="w-9 h-1 rounded-full bg-[#737786]/40 dark:bg-[#C8CEE0]/35" />
            </div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Editor Quick Tips</h2>
              <button
                type="button"
                onClick={() => setShowTipsModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4A4E5C] dark:text-[#A8B0C2] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[#4A4E5C] dark:text-[#A8B0C2] leading-relaxed">
              <li>• Drag the timeline filmstrip horizontally to scrub across clips.</li>
              <li>• Drag text & stickers with 1 finger or pinch & twist with 2 fingers.</li>
              <li>• Open Audio to browse Music Store categories or upload MP3/M4A files.</li>
              <li>• Use the Skip Edit button in the top bar anytime to post original media directly.</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowTipsModal(false)}
              className="w-full py-3 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-[0.99] text-white text-xs font-bold transition-all"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* EXPORT PROGRESS & GALLERY DOWNLOAD + AUTO-SAVE OVERLAY */}
      {showExportModal && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="w-full sm:max-w-md bg-[#E3E7F2] dark:bg-[#222836] border-t sm:border border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-t-[28px] sm:rounded-[28px] px-5 pt-2 sm:pt-5 pb-7 shadow-2xl text-[#1A1C22] dark:text-[#F3F5FA]">
            <div className="flex justify-center pt-1 pb-2 sm:hidden">
              <span className="w-9 h-1 rounded-full bg-[#737786]/40 dark:bg-[#C8CEE0]/35" />
            </div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-base font-bold">
                  {postPublished ? (initialEditorMode === 'story' ? 'Story Posted!' : 'Post Published!') : (initialEditorMode === 'story' ? 'Posting Story...' : 'Posting Media...')}
                </h2>
                <p className="text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2]">
                  {postPublished
                    ? (initialEditorMode === 'story' ? 'Published to your Story & saved in My Projects' : 'Published to Home Feed & saved in My Projects')
                    : (initialEditorMode === 'story' ? 'Preparing your Story & saving to My Projects' : 'Preparing your Post & saving to My Projects')}
                </p>
              </div>
              {!isExporting && (
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  aria-label="Close export modal"
                  className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#4A4E5C] dark:text-[#A8B0C2] hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {postPublished ? (
              <div className="py-2 text-center space-y-3">
                <div className="flex items-center justify-center gap-3 bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-2xl p-3 text-left">
                  <img
                    src={lastExportResult?.thumbnailDataUrl || editorState.clips[0]?.src || SAMPLE_IMAGES.lake}
                    alt="Exported preview"
                    referrerPolicy="no-referrer"
                    className="w-14 h-20 rounded-xl object-cover shrink-0 border border-black/10 dark:border-white/10"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">{initialEditorMode === 'story' ? 'Posted to Story & My Projects' : 'Posted to Home & My Projects'}</span>
                    </div>
                    {lastExportResult?.filename && (
                      <div className="text-[11px] font-mono truncate text-[#1A1C22] dark:text-[#F3F5FA]">
                        {lastExportResult.filename}
                      </div>
                    )}
                    <div className="text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] font-mono tabular-nums">
                      {editorState.clips.length} clip(s) · {formatTime(totalDuration)} · {editorState.aspectId.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isDownloadingAgain}
                    onClick={async () => {
                      if (!lastExportResult || isDownloadingAgain) return;
                      setIsDownloadingAgain(true);
                      try {
                        const resp = await fetch(lastExportResult.downloadUrl);
                        const blob = await resp.blob();
                        const mb = (blob.size / (1024 * 1024)).toFixed(1);
                        const sizeLabel = blob.size >= 1024 * 1024 ? `${mb} MB` : `${Math.max(1, Math.round(blob.size / 1024))} KB`;
                        const objUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = objUrl;
                        a.download = lastExportResult.filename || 'SocialIndia_Video.mp4';
                        a.style.display = 'none';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
                        setDownloadToastInfo(`Complete this video · ${sizeLabel}`);
                        setTimeout(() => setDownloadToastInfo(null), 4000);
                      } finally {
                        setIsDownloadingAgain(false);
                      }
                    }}
                    className="min-h-[44px] px-3 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/25 dark:border-[#C8CEE0]/20 hover:brightness-95 active:scale-[0.98] text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-75"
                  >
                    {isDownloadingAgain ? (
                      <span className="w-4 h-4 rounded-full border-2 border-[#D91B42] border-t-transparent animate-spin inline-block" />
                    ) : (
                      <Download className="w-4 h-4 text-[#D91B42] dark:text-[#FF4D6D]" />
                    )}
                    <span>{isDownloadingAgain ? 'Saving...' : 'Download Again'}</span>
                  </button>
                  {downloadToastInfo && (
                    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-3.5 py-1.5 rounded-full bg-zinc-900/95 text-white text-[11px] font-semibold shadow-lg border border-white/15 whitespace-nowrap">
                      {downloadToastInfo}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowExportModal(false);
                      handleOpenProjectsPage();
                    }}
                    className="min-h-[44px] px-3 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/25 dark:border-[#C8CEE0]/20 hover:brightness-95 active:scale-[0.98] text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                  >
                    <FolderOpen className="w-4 h-4 text-[#D91B42] dark:text-[#FF4D6D]" />
                    <span>My Projects</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    setShowExportModal(false);
                    if (pendingExportPayload) {
                      const payloadToSend = pendingExportPayload;
                      setPendingExportPayload(null);
                      if (onPublishPost) {
                        await onPublishPost(payloadToSend);
                      } else if (onExportComplete) {
                        await onExportComplete(payloadToSend);
                      }
                    }
                    const closeHandler = onClose || onBackHome;
                    if (closeHandler) closeHandler();
                  }}
                  className="w-full min-h-[44px] py-3 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] hover:brightness-110 active:scale-[0.99] text-white text-xs font-bold transition-all"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-3.5 py-2">
                {(() => {
                  const exportClip = editorState.clips[0];
                  const exportEffectId = skipEditMode
                    ? 'none'
                    : effectiveEffectSegments.find((e) => e.effectId && e.effectId !== 'none')?.effectId ||
                      resolveActiveEffectId(exportClip?.effectId, editorState.effectId);
                  const exportFrame = skipEditMode ? null : effectiveFrameSegments[0]?.frame || null;
                  return (
                    <div className="relative h-32 rounded-2xl overflow-hidden bg-[#0B0D12] border border-[#737786]/20 dark:border-[#C8CEE0]/14 flex items-center justify-center">
                      <div className={`w-full h-full ${getEffectCssClass(exportEffectId)}`}>
                        {exportClip?.type === 'video' ? (
                          <video
                            src={exportClip?.src}
                            muted
                            className="w-full h-full object-cover opacity-90"
                          />
                        ) : (
                          <img
                            src={exportClip?.src || SAMPLE_IMAGES.lake}
                            alt="Export preview"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover opacity-90"
                          />
                        )}
                      </div>
                      <EffectOverlayLayer
                        effectId={exportEffectId}
                        mediaSrc={exportClip?.src || SAMPLE_IMAGES.lake}
                        compact
                      />
                      {exportFrame && <FrameOverlayLayer frame={exportFrame} compact />}
                    </div>
                  );
                })()}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="font-mono tabular-nums text-[#4A4E5C] dark:text-[#A8B0C2] truncate pr-2">
                      {exportStageLabel}
                    </span>
                    <span className="font-mono tabular-nums text-[#D91B42] dark:text-[#FF4D6D] shrink-0">
                      {exportProgress}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#DAE0EE] dark:bg-[#141821] overflow-hidden">
                    <div
                      style={{ width: `${exportProgress}%` }}
                      className="h-full bg-[#D91B42] dark:bg-[#FF4D6D] transition-all duration-150"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      exportAbortRef.current?.abort();
                    }}
                    className="w-full min-h-[40px] mt-1 rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/25 dark:border-[#C8CEE0]/20 text-[#4A4E5C] dark:text-[#A8B0C2] hover:brightness-95 active:scale-[0.98] text-xs font-semibold transition-all"
                  >
                    {initialEditorMode === 'story' ? 'Cancel Story' : 'Cancel Post'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MY PROJECTS / DRAFTS PAGE OVERLAY */}
      {showProjectsPage && (
        <div
          onClick={() => setOpenProjectMenuId(null)}
          className="absolute inset-0 z-50 flex flex-col bg-[#F6F7FB] dark:bg-[#0B0D12] text-[#1A1C22] dark:text-[#F3F5FA]"
        >
          <header className="h-[56px] shrink-0 px-3 flex items-center justify-between bg-[#F8F9FD] dark:bg-[#0E1117] border-b border-[#737786]/20 dark:border-[#C8CEE0]/14">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setShowProjectsPage(false)}
                aria-label="Back to editor"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-sm font-bold truncate">My Projects & Drafts</h2>
                <p className="text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] truncate">
                  {savedProjects.length} saved {savedProjects.length === 1 ? 'draft' : 'drafts'} · Auto-saved on Export
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowNewProjectConfirm(true)}
                className="min-h-[36px] px-3 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] text-white text-xs font-bold hover:brightness-110 active:scale-95 transition-all flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Project</span>
              </button>
              <button
                type="button"
                onClick={() => setShowProjectsPage(false)}
                className="min-h-[36px] px-3 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-xs font-semibold hover:brightness-95 dark:hover:brightness-110 active:scale-95 transition-all shrink-0"
              >
                Editor
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            {projectsLoading ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-[#4A4E5C] dark:text-[#A8B0C2]">
                <Loader2 className="w-6 h-6 animate-spin text-[#D91B42] dark:text-[#FF4D6D]" />
                <span>Loading saved drafts...</span>
              </div>
            ) : savedProjects.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-xs mx-auto gap-3">
                <div className="w-14 h-14 rounded-2xl bg-[#E3E7F2] dark:bg-[#222836] flex items-center justify-center">
                  <FolderOpen className="w-7 h-7 text-[#D91B42] dark:text-[#FF4D6D]" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold">No Saved Projects Yet</h3>
                  <p className="text-xs text-[#4A4E5C] dark:text-[#A8B0C2] leading-relaxed">
                    Tap Export anytime to download your photo or video to your gallery and automatically keep an editable project copy here.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProjectsPage(false)}
                  className="min-h-[44px] px-6 rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] text-white text-xs font-bold hover:brightness-110 active:scale-95 transition-all"
                >
                  Back to Studio
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pb-6">
                {savedProjects.map((project) => {
                  const dateObj = new Date(project.updatedAt || project.createdAt);
                  const formattedDate = dateObj.toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  const formattedTime = dateObj.toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const isMenuOpen = openProjectMenuId === project.id;
                  const isActiveDraft = activeProjectId === project.id;

                  return (
                    <div
                      key={project.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenProjectForEdit(project);
                      }}
                      className={`relative flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer bg-white dark:bg-[#161B26] hover:border-[#D91B42]/50 dark:hover:border-[#FF4D6D]/50 ${
                        isActiveDraft
                          ? 'border-[#D91B42] dark:border-[#FF4D6D]'
                          : 'border-[#737786]/20 dark:border-[#C8CEE0]/14'
                      }`}
                    >
                      <div className="relative w-16 h-24 rounded-xl overflow-hidden bg-[#0B0D12] shrink-0 border border-black/10 dark:border-white/10">
                        <img
                          src={project.thumbnail || project.editorState?.clips?.[0]?.src || SAMPLE_IMAGES.lake}
                          alt={project.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono tabular-nums text-white">
                          {formatTime(project.duration)}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-xs font-bold truncate text-[#1A1C22] dark:text-[#F3F5FA]">
                            {project.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2]">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {formattedDate} · {formattedTime}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#4A4E5C] dark:text-[#A8B0C2] truncate font-mono tabular-nums">
                          {project.clipCount} clip{project.clipCount === 1 ? '' : 's'} · {ASPECT_PRESETS.find((a) => a.id === project.aspectId)?.label || project.aspectId} · {project.trackTitle || 'Original Audio'}
                        </div>
                      </div>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenProjectMenuId((prev) => (prev === project.id ? null : project.id));
                          }}
                          aria-label={`Project options for ${project.title}`}
                          className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#4A4E5C] dark:text-[#A8B0C2] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>

                        {isMenuOpen && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-11 z-30 w-40 rounded-2xl bg-white dark:bg-[#222836] border border-[#737786]/25 dark:border-[#C8CEE0]/20 shadow-xl py-1.5 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenProjectForEdit(project)}
                              className="w-full min-h-[42px] px-3.5 flex items-center gap-2.5 text-left text-xs font-semibold text-[#1A1C22] dark:text-[#F3F5FA] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#D91B42] dark:text-[#FF4D6D]" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSavedProject(project.id)}
                              className="w-full min-h-[42px] px-3.5 flex items-center gap-2.5 text-left text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* NEW PROJECT / RESET CONFIRMATION BOTTOM SHEET */}
      {showNewProjectConfirm && (
        <div
          onClick={() => setShowNewProjectConfirm(false)}
          className="absolute inset-0 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-[60]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-[#E3E7F2] dark:bg-[#222836] border-t sm:border border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-t-[28px] sm:rounded-[28px] px-5 pt-2 sm:pt-5 pb-7 space-y-4 shadow-2xl text-[#1A1C22] dark:text-[#F3F5FA]"
          >
            <div className="flex justify-center pt-1 pb-1 sm:hidden">
              <span className="w-9 h-1 rounded-full bg-[#737786]/40 dark:bg-[#C8CEE0]/35" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold">Start New Project?</h2>
              <p className="text-xs text-[#4A4E5C] dark:text-[#A8B0C2] leading-relaxed">
                This resets the active timeline back to a fresh starter project. Exported drafts in My Projects stay saved.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowNewProjectConfirm(false)}
                className="min-h-[44px] rounded-full bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/25 dark:border-[#C8CEE0]/20 text-xs font-bold hover:brightness-95 active:scale-95 transition-all"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={handleConfirmNewProject}
                className="min-h-[44px] rounded-full bg-[#D91B42] dark:bg-[#FF4D6D] text-white text-xs font-bold hover:brightness-110 active:scale-95 transition-all"
              >
                New Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { MediaEditorStudio as MobileEditor };

