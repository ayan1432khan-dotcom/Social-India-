import { StudioEditorBridge } from '../../studio-editor/StudioEditorBridge';
import {
  ChangeEvent,
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent,
  WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  Crop,
  Download,
  Eye,
  FlipHorizontal2,
  Gauge,
  Hash,
  Loader2,
  MapPin,
  Minus,
  Music2,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Scissors,
  Send,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { MediaVisualEdits } from '../../types';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_CROP_RECT,
  EDITOR_ASPECT_RATIOS,
  EDITOR_FILTERS,
  EDITOR_FONTS,
  EDITOR_FRAMES,
  EMOJI_STICKER_COLLECTION,
  EditorAdjustments,
  EditorAspectRatioId,
  EditorCropRect,
  EditorDrawStroke,
  EditorFilterId,
  EditorFontId,
  EditorFrameId,
  EditorStickerLayer,
  EditorTextLayer,
  EditorToolTab,
  HASHTAG_STICKER_PRESETS,
  LOCATION_STICKER_PRESETS,
  TEXT_AND_BRUSH_COLORS,
  buildCompositeCssFilter,
  getAspectRatioNumber,
  getEffectiveVignette,
} from './EditorData';
import {
  VideoAudioMixerTool,
  VideoSpeedTool,
  VideoTrimmerTool,
  getMusicTrackAudioUrl,
} from './VideoEditorTools';
import { EmojiGifPicker, insertTextAtCursor } from '../EmojiGifPicker';

export interface MediaEditorResult {
  file: File;
  previewUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  destination: 'post' | 'story';
  aspectId: EditorAspectRatioId;
  posterUrl?: string;
  mediaEdits?: MediaVisualEdits;
}

interface MediaEditorModalProps {
  isOpen: boolean;
  mediaSrc: string | null;
  mediaFile?: Blob | File | null;
  mediaType: 'image' | 'video';
  mode?: 'social' | 'chat';
  isHd?: boolean;
  initialMode?: 'post' | 'story';
  initialCaption?: string;
  userCity?: string;
  onClose: () => void;
  onPublish: (result: MediaEditorResult) => void | Promise<void>;
  onShowToast?: (message: string) => void;
}

interface EditorSnapshot {
  filterId: EditorFilterId;
  magicHdEnhance: boolean;
  adjustments: EditorAdjustments;
  aspectId: EditorAspectRatioId;
  cropRect: EditorCropRect;
  blurFill: boolean;
  rotation: number;
  flipped: boolean;
  zoom: number;
  panOffset: { x: number; y: number };
  frameId: EditorFrameId;
  textLayers: EditorTextLayer[];
  stickerLayers: EditorStickerLayer[];
  strokes: EditorDrawStroke[];
  trimStart: number;
  trimEnd: number;
  playbackRate: number;
  originalVolume: number;
  originalMuted: boolean;
  musicTrackId: string | null;
  musicTrackTitle: string;
  musicVolume: number;
  customMusicUrl?: string;
}

type SelectedItemRef =
  | { type: 'text'; id: string }
  | { type: 'sticker'; id: string }
  | null;

type AdjustmentKey = keyof EditorAdjustments;
type CropHandleKind = 'move' | 'tl' | 'tr' | 'bl' | 'br' | 't' | 'r' | 'b' | 'l';

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function getTouchDistance(t1: React.Touch, t2: React.Touch): number {
  const dx = t2.clientX - t1.clientX;
  const dy = t2.clientY - t1.clientY;
  return Math.hypot(dx, dy);
}

function getTouchAngleDeg(t1: React.Touch, t2: React.Touch): number {
  return (Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) * 180) / Math.PI;
}

function isCropCustomized(rect: EditorCropRect): boolean {
  return rect.x > 0.006 || rect.y > 0.006 || rect.w < 0.994 || rect.h < 0.994;
}

export function MediaEditorModal({
  isOpen,
  mediaSrc,
  mediaFile,
  mediaType,
  mode = 'social',
  isHd = false,
  initialMode = 'post',
  initialCaption = '',
  userCity,
  onClose,
  onPublish,
  onShowToast,
}: MediaEditorModalProps) {
  if (mode !== 'chat') {
    return (
      <StudioEditorBridge
        isOpen={isOpen}
        mediaSrc={mediaSrc}
        mediaFile={mediaFile}
        mediaType={mediaType}
        initialMode={initialMode}
        initialCaption={initialCaption}
        onClose={onClose}
        onPublish={onPublish}
        onShowToast={onShowToast}
      />
    );
  }

  const [destination, setDestination] = useState<'post' | 'story'>(initialMode);
  const [activeTab, setActiveTab] = useState<EditorToolTab | null>(null);
  const [caption, setCaption] = useState(initialCaption);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);

  // Core edit state
  const [filterId, setFilterId] = useState<EditorFilterId>('original');
  const [magicHdEnhance, setMagicHdEnhance] = useState(false);
  const [adjustments, setAdjustments] = useState<EditorAdjustments>(DEFAULT_ADJUSTMENTS);
  const [activeAdjKey, setActiveAdjKey] = useState<AdjustmentKey>('brightness');
  const [aspectId, setAspectId] = useState<EditorAspectRatioId>(
    initialMode === 'story' ? '9:16' : 'free'
  );
  const [cropRect, setCropRect] = useState<EditorCropRect>(DEFAULT_CROP_RECT);
  const [blurFill, setBlurFill] = useState<boolean>(initialMode === 'story');
  const [rotation, setRotation] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [frameId, setFrameId] = useState<EditorFrameId>('none');

  // Overlays & drawing
  const [textLayers, setTextLayers] = useState<EditorTextLayer[]>([]);
  const [stickerLayers, setStickerLayers] = useState<EditorStickerLayer[]>([]);
  const [strokes, setStrokes] = useState<EditorDrawStroke[]>([]);
  const [selectedItem, setSelectedItem] = useState<SelectedItemRef>(null);

  // Text editor draft controls
  const [textDraft, setTextDraft] = useState('');
  const [textFontId, setTextFontId] = useState<EditorFontId>('modern');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [textBgStyle, setTextBgStyle] = useState<'none' | 'solid' | 'glass'>('glass');
  const [textFontSize, setTextFontSize] = useState(24);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  // Draw controls
  const [brushColor, setBrushColor] = useState('#FF9933');
  const [brushSize, setBrushSize] = useState(6);
  const [brushNeon, setBrushNeon] = useState(true);

  // Sticker sub-tabs
  const [stickerCategory, setStickerCategory] = useState<'location' | 'hashtag' | 'emoji'>(
    'location'
  );
  const [customStickerText, setCustomStickerText] = useState('');

  // Video Trimmer, Speed & Audio Mixer states
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoCurrentTime, setVideoCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [originalVolume, setOriginalVolume] = useState(100);
  const [originalMuted, setOriginalMuted] = useState(false);
  const [musicTrackId, setMusicTrackId] = useState<string | null>(null);
  const [musicTrackTitle, setMusicTrackTitle] = useState('');
  const [musicVolume, setMusicVolume] = useState(65);
  const [customMusicUrl, setCustomMusicUrl] = useState<string | undefined>(undefined);

  // Playback / UI state
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 1080, h: 1080 });
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCompareOriginal, setIsCompareOriginal] = useState(false);
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [isSavingGallery, setIsSavingGallery] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [localToast, setLocalToast] = useState<string | null>(null);

  // History stack
  const [historyCount, setHistoryCount] = useState(0);
  const historyRef = useRef<EditorSnapshot[]>([]);

  // DOM & Interaction refs
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgElementRef = useRef<HTMLImageElement | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const blurVideoElementRef = useRef<HTMLVideoElement | null>(null);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const captionInputRef = useRef<HTMLInputElement | null>(null);
  const textDraftInputRef = useRef<HTMLInputElement | null>(null);
  const [stageBox, setStageBox] = useState<{ width: number; height: number }>({
    width: 320,
    height: 480,
  });

  const activeStrokeRef = useRef<EditorDrawStroke | null>(null);
  const dragStateRef = useRef<{
    item: NonNullable<SelectedItemRef>;
    startClientX: number;
    startClientY: number;
    origXPct: number;
    origYPct: number;
    moved: boolean;
  } | null>(null);

  const mediaPanRef = useRef<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const cropDragRef = useRef<{
    handle: CropHandleKind;
    startClientX: number;
    startClientY: number;
    origRect: EditorCropRect;
    moved: boolean;
  } | null>(null);

  const pinchStateRef = useRef<{
    mode: 'item' | 'media';
    item?: NonNullable<SelectedItemRef>;
    startDist: number;
    startAngle: number;
    origScale: number;
    origRotation: number;
    origPanX: number;
    origPanY: number;
    startCenterX: number;
    startCenterY: number;
  } | null>(null);

  const captureSnapshot = useCallback(
    (): EditorSnapshot => ({
      filterId,
      magicHdEnhance,
      adjustments: { ...adjustments },
      aspectId,
      cropRect: { ...cropRect },
      blurFill,
      rotation,
      flipped,
      zoom,
      panOffset: { ...panOffset },
      frameId,
      textLayers: textLayers.map((item) => ({ ...item })),
      stickerLayers: stickerLayers.map((item) => ({ ...item })),
      strokes: strokes.map((s) => ({ ...s, points: s.points.map((p) => ({ ...p })) })),
      trimStart,
      trimEnd,
      playbackRate,
      originalVolume,
      originalMuted,
      musicTrackId,
      musicTrackTitle,
      musicVolume,
      customMusicUrl,
    }),
    [
      filterId,
      magicHdEnhance,
      adjustments,
      aspectId,
      cropRect,
      blurFill,
      rotation,
      flipped,
      zoom,
      panOffset,
      frameId,
      textLayers,
      stickerLayers,
      strokes,
      trimStart,
      trimEnd,
      playbackRate,
      originalVolume,
      originalMuted,
      musicTrackId,
      musicTrackTitle,
      musicVolume,
      customMusicUrl,
    ]
  );

  const pushHistory = useCallback(() => {
    historyRef.current = [...historyRef.current.slice(-29), captureSnapshot()];
    setHistoryCount(historyRef.current.length);
  }, [captureSnapshot]);

  const handleUndo = useCallback(() => {
    const prev = historyRef.current.pop();
    setHistoryCount(historyRef.current.length);
    if (!prev) return;
    setFilterId(prev.filterId);
    setMagicHdEnhance(prev.magicHdEnhance);
    setAdjustments(prev.adjustments);
    setAspectId(prev.aspectId);
    setCropRect(prev.cropRect);
    setBlurFill(prev.blurFill);
    setRotation(prev.rotation);
    setFlipped(prev.flipped);
    setZoom(prev.zoom);
    setPanOffset(prev.panOffset);
    setFrameId(prev.frameId);
    setTextLayers(prev.textLayers);
    setStickerLayers(prev.stickerLayers);
    setStrokes(prev.strokes);
    setTrimStart(prev.trimStart);
    setTrimEnd(prev.trimEnd);
    setPlaybackRate(prev.playbackRate);
    setOriginalVolume(prev.originalVolume);
    setOriginalMuted(prev.originalMuted);
    setMusicTrackId(prev.musicTrackId);
    setMusicTrackTitle(prev.musicTrackTitle);
    setMusicVolume(prev.musicVolume);
    setCustomMusicUrl(prev.customMusicUrl);
    setSelectedItem(null);
    setEditingTextId(null);
  }, []);

  const handleResetAll = useCallback(() => {
    pushHistory();
    setFilterId('original');
    setMagicHdEnhance(false);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setAspectId(destination === 'story' ? '9:16' : 'free');
    setCropRect(DEFAULT_CROP_RECT);
    setBlurFill(destination === 'story');
    setRotation(0);
    setFlipped(false);
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
    setFrameId('none');
    setTextLayers([]);
    setStickerLayers([]);
    setStrokes([]);
    setTrimStart(0);
    setTrimEnd(videoDuration > 0 ? videoDuration : 0);
    setPlaybackRate(1);
    setOriginalVolume(100);
    setOriginalMuted(false);
    setMusicTrackId(null);
    setMusicTrackTitle('');
    setMusicVolume(65);
    setCustomMusicUrl(undefined);
    setSelectedItem(null);
    setEditingTextId(null);
  }, [destination, pushHistory, videoDuration]);

  const showNotice = useCallback(
    (msg: string) => {
      setLocalToast(msg);
      onShowToast?.(msg);
      window.setTimeout(() => {
        setLocalToast((prev) => (prev === msg ? null : prev));
      }, 2400);
    },
    [onShowToast]
  );

  // Initialize state cleanly whenever modal opens with new media
  useEffect(() => {
    if (!isOpen || !mediaSrc) return;
    setDestination(initialMode);
    setCaption(initialCaption);
    setIsCaptionExpanded(false);
    setActiveTab(null);
    setFilterId('original');
    setMagicHdEnhance(false);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setAspectId(initialMode === 'story' ? '9:16' : 'free');
    setCropRect(DEFAULT_CROP_RECT);
    setBlurFill(initialMode === 'story');
    setRotation(0);
    setFlipped(false);
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
    setFrameId('none');
    setTextLayers([]);
    setStickerLayers([]);
    setStrokes([]);
    setVideoDuration(0);
    setVideoCurrentTime(0);
    setTrimStart(0);
    setTrimEnd(0);
    setPlaybackRate(1);
    setOriginalVolume(100);
    setOriginalMuted(false);
    setMusicTrackId(null);
    setMusicTrackTitle('');
    setMusicVolume(65);
    setCustomMusicUrl(undefined);
    setSelectedItem(null);
    setEditingTextId(null);
    setTextDraft('');
    setTextFontSize(24);
    setIsVideoPaused(false);
    setIsCompareOriginal(false);
    setIsLoaded(false);
    historyRef.current = [];
    setHistoryCount(0);
  }, [isOpen, mediaSrc, mediaType, initialMode, initialCaption]);

  // Mutually exclusive handlers between Caption box and bottom Tool drawers
  const openCaptionEditor = useCallback(() => {
    setActiveTab(null);
    setIsCaptionExpanded(true);
    requestAnimationFrame(() => {
      captionInputRef.current?.focus();
    });
  }, []);

  const collapseCaptionEditor = useCallback(() => {
    setIsCaptionExpanded(false);
    captionInputRef.current?.blur();
  }, []);

  const toggleToolTab = useCallback((toolId: EditorToolTab) => {
    setIsCaptionExpanded(false);
    captionInputRef.current?.blur();
    setActiveTab((prev) => (prev === toolId ? null : toolId));
  }, []);

  const openToolTab = useCallback((toolId: EditorToolTab) => {
    setIsCaptionExpanded(false);
    captionInputRef.current?.blur();
    setActiveTab(toolId);
  }, []);

  // Body scroll lock & Escape handler
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPublishing && !isSavingGallery) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, isPublishing, isSavingGallery, onClose]);

  const activeMusicSrc = useMemo(
    () => (mediaType === 'video' ? getMusicTrackAudioUrl(musicTrackId, customMusicUrl) : null),
    [mediaType, musicTrackId, customMusicUrl]
  );

  // Real-time sync for video playback rate, volume, mute, and background music mixer
  useEffect(() => {
    if (!isOpen || mediaType !== 'video') return;
    const v = videoElementRef.current;
    if (v) {
      v.playbackRate = playbackRate;
      v.muted = originalMuted || originalVolume === 0;
      v.volume = Math.max(0, Math.min(1, originalVolume / 100));
    }
    const bv = blurVideoElementRef.current;
    if (bv) {
      bv.playbackRate = playbackRate;
    }
  }, [isOpen, mediaType, playbackRate, originalVolume, originalMuted]);

  useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, musicVolume / 100));
    if (isOpen && mediaType === 'video' && activeMusicSrc && !isVideoPaused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isOpen, mediaType, activeMusicSrc, musicVolume, isVideoPaused]);

  // Tight trim loop enforcement while playing video
  useEffect(() => {
    if (!isOpen || mediaType !== 'video' || isVideoPaused) return;
    const effectiveEnd = trimEnd > trimStart ? trimEnd : videoDuration;
    if (effectiveEnd <= 0) return;

    const id = window.setInterval(() => {
      const v = videoElementRef.current;
      if (!v || v.paused) return;
      const cur = v.currentTime;
      setVideoCurrentTime(cur);
      if (cur < trimStart - 0.06 || cur >= effectiveEnd - 0.04) {
        v.currentTime = trimStart;
        if (blurVideoElementRef.current) {
          blurVideoElementRef.current.currentTime = trimStart;
        }
      }
    }, 80);

    return () => window.clearInterval(id);
  }, [isOpen, mediaType, isVideoPaused, trimStart, trimEnd, videoDuration]);

  // Base uncropped ratio & effective display ratio (applies crop ratio when Crop panel is closed)
  const baseRatio = useMemo(() => {
    const fixedRatio = getAspectRatioNumber(aspectId);
    if (fixedRatio) return fixedRatio;
    const isSwapped = rotation % 180 !== 0;
    const w = isSwapped ? naturalSize.h : naturalSize.w;
    const h = isSwapped ? naturalSize.w : naturalSize.h;
    if (w > 0 && h > 0) return w / h;
    return 1;
  }, [aspectId, naturalSize.h, naturalSize.w, rotation]);

  const effectiveRatio = useMemo(() => {
    if (activeTab === 'crop' || !isCropCustomized(cropRect)) {
      return baseRatio;
    }
    return baseRatio * (cropRect.w / Math.max(0.05, cropRect.h));
  }, [activeTab, baseRatio, cropRect]);

  // Measure available stage container and fit stageBox edge-to-edge without outer black margins
  useLayoutEffect(() => {
    if (!isOpen) return;
    const wrap = stageWrapRef.current;
    if (!wrap) return;

    const updateSize = () => {
      const sideAllowance = activeTab === 'crop' ? 62 : 0;
      const availW = Math.max(160, wrap.clientWidth - sideAllowance);
      const availH = Math.max(160, wrap.clientHeight);
      let w = availW;
      let h = w / effectiveRatio;
      if (h > availH) {
        h = availH;
        w = h * effectiveRatio;
      }
      setStageBox({
        width: Math.max(140, Math.round(w)),
        height: Math.max(140, Math.round(h)),
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [isOpen, effectiveRatio, activeTab, isCaptionExpanded]);

  // Redraw freehand strokes onto the live overlay canvas
  const renderStrokesToCanvas = useCallback(
    (
      canvas: HTMLCanvasElement,
      strokeList: EditorDrawStroke[],
      liveStroke: EditorDrawStroke | null
    ) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const all = liveStroke ? [...strokeList, liveStroke] : strokeList;
      for (const stroke of all) {
        if (stroke.points.length === 0) continue;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = (stroke.width / 360) * Math.min(canvas.width, canvas.height);
        if (stroke.neon) {
          ctx.shadowColor = stroke.color;
          ctx.shadowBlur = ctx.lineWidth * 1.9;
        }
        ctx.beginPath();
        stroke.points.forEach((pt, index) => {
          const px = pt.x * canvas.width;
          const py = pt.y * canvas.height;
          if (index === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        if (stroke.points.length === 1) {
          const px = stroke.points[0].x * canvas.width;
          const py = stroke.points[0].y * canvas.height;
          ctx.lineTo(px + 0.01, py + 0.01);
        }
        ctx.stroke();
        ctx.restore();
      }
    },
    []
  );

  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.width = Math.max(2, Math.round(stageBox.width * (window.devicePixelRatio || 1)));
    canvas.height = Math.max(2, Math.round(stageBox.height * (window.devicePixelRatio || 1)));
    renderStrokesToCanvas(canvas, strokes, activeStrokeRef.current);
  }, [stageBox.width, stageBox.height, strokes, renderStrokesToCanvas]);

  const compositeCssFilter = useMemo(() => {
    if (isCompareOriginal) return 'none';
    return buildCompositeCssFilter(filterId, adjustments, magicHdEnhance);
  }, [isCompareOriginal, filterId, adjustments, magicHdEnhance]);

  const effectiveVignette = useMemo(
    () => (isCompareOriginal ? 0 : getEffectiveVignette(filterId, adjustments)),
    [isCompareOriginal, filterId, adjustments]
  );

  // Freehand draw handlers
  const getNormalizedStagePoint = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { x: 0.5, y: 0.5 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handleDrawPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activeTab !== 'draw') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedStagePoint(e.clientX, e.clientY);
    activeStrokeRef.current = {
      id: `st-${Date.now()}`,
      color: brushColor,
      width: brushSize,
      neon: brushNeon,
      points: [pt],
    };
    if (drawCanvasRef.current) {
      renderStrokesToCanvas(drawCanvasRef.current, strokes, activeStrokeRef.current);
    }
  };

  const handleDrawPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activeTab !== 'draw' || !activeStrokeRef.current) return;
    const pt = getNormalizedStagePoint(e.clientX, e.clientY);
    activeStrokeRef.current.points.push(pt);
    if (drawCanvasRef.current) {
      renderStrokesToCanvas(drawCanvasRef.current, strokes, activeStrokeRef.current);
    }
  };

  const handleDrawPointerEnd = () => {
    if (!activeStrokeRef.current) return;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (completed.points.length > 0) {
      pushHistory();
      setStrokes((prev) => [...prev, completed]);
    }
  };

  // Manual Crop Handle Dragging
  const startCropDrag = (e: ReactPointerEvent<HTMLDivElement>, handle: CropHandleKind) => {
    if (activeTab !== 'crop') return;
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore unsupported pointer capture
    }
    cropDragRef.current = {
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origRect: { ...cropRect },
      moved: false,
    };
  };

  // Overlay Item Dragging (Text & Stickers)
  const startOverlayDrag = (
    e: ReactPointerEvent<HTMLDivElement>,
    item: NonNullable<SelectedItemRef>,
    origXPct: number,
    origYPct: number
  ) => {
    if (activeTab === 'draw' || activeTab === 'crop') return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore unsupported pointer capture
    }
    setSelectedItem(item);
    dragStateRef.current = {
      item,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origXPct,
      origYPct,
      moved: false,
    };
  };

  // Direct Media Stage 1-Finger Drag/Pan
  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activeTab === 'draw' || activeTab === 'crop') return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    setSelectedItem(null);
    mediaPanRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: panOffset.x,
      origY: panOffset.y,
      moved: false,
    };
  };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // 1. Crop Box Drag / Resize
      const cropDrag = cropDragRef.current;
      if (cropDrag) {
        const dx = (e.clientX - cropDrag.startClientX) / rect.width;
        const dy = (e.clientY - cropDrag.startClientY) / rect.height;
        if (!cropDrag.moved && (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004)) {
          cropDrag.moved = true;
          pushHistory();
        }
        if (!cropDrag.moved) return;

        const o = cropDrag.origRect;
        const minSize = 0.16;
        let nextX = o.x;
        let nextY = o.y;
        let nextW = o.w;
        let nextH = o.h;

        if (cropDrag.handle === 'move') {
          nextX = Math.max(0, Math.min(1 - o.w, o.x + dx));
          nextY = Math.max(0, Math.min(1 - o.h, o.y + dy));
        } else {
          if (cropDrag.handle.includes('l')) {
            const clampedLeft = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
            nextW = o.w + (o.x - clampedLeft);
            nextX = clampedLeft;
          }
          if (cropDrag.handle.includes('r')) {
            nextW = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
          }
          if (cropDrag.handle.includes('t')) {
            const clampedTop = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
            nextH = o.h + (o.y - clampedTop);
            nextY = clampedTop;
          }
          if (cropDrag.handle.includes('b')) {
            nextH = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
          }
        }

        setCropRect({
          x: Number(nextX.toFixed(4)),
          y: Number(nextY.toFixed(4)),
          w: Number(nextW.toFixed(4)),
          h: Number(nextH.toFixed(4)),
        });
        return;
      }

      // 2. Text / Sticker Drag
      const drag = dragStateRef.current;
      if (drag && !pinchStateRef.current) {
        const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
        const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;
        if (!drag.moved && (Math.abs(dxPct) > 0.5 || Math.abs(dyPct) > 0.5)) {
          drag.moved = true;
          pushHistory();
        }
        if (!drag.moved) return;

        const nextX = Math.max(8, Math.min(92, drag.origXPct + dxPct));
        const nextY = Math.max(8, Math.min(92, drag.origYPct + dyPct));

        if (drag.item.type === 'text') {
          setTextLayers((prev) =>
            prev.map((layer) =>
              layer.id === drag.item.id ? { ...layer, xPct: nextX, yPct: nextY } : layer
            )
          );
        } else {
          setStickerLayers((prev) =>
            prev.map((layer) =>
              layer.id === drag.item.id ? { ...layer, xPct: nextX, yPct: nextY } : layer
            )
          );
        }
        return;
      }

      // 3. Direct Media Canvas Pan Drag
      const mediaPan = mediaPanRef.current;
      if (mediaPan && !pinchStateRef.current) {
        const dxPct = ((e.clientX - mediaPan.startClientX) / rect.width) * 100;
        const dyPct = ((e.clientY - mediaPan.startClientY) / rect.height) * 100;
        if (!mediaPan.moved && (Math.abs(dxPct) > 0.8 || Math.abs(dyPct) > 0.8)) {
          mediaPan.moved = true;
          pushHistory();
        }
        if (!mediaPan.moved) return;

        setPanOffset({
          x: Math.max(-45, Math.min(45, mediaPan.origX + dxPct)),
          y: Math.max(-45, Math.min(45, mediaPan.origY + dyPct)),
        });
      }
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
      mediaPanRef.current = null;
      cropDragRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [pushHistory]);

  const handleStageTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && activeTab !== 'draw' && activeTab !== 'crop') {
      e.preventDefault();
      dragStateRef.current = null;
      mediaPanRef.current = null;
      const dist = Math.max(10, getTouchDistance(e.touches[0], e.touches[1]));
      const angle = getTouchAngleDeg(e.touches[0], e.touches[1]);
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;

      if (selectedItem) {
        const targetLayer =
          selectedItem.type === 'text'
            ? textLayers.find((l) => l.id === selectedItem.id)
            : stickerLayers.find((l) => l.id === selectedItem.id);
        if (!targetLayer) return;
        pushHistory();
        pinchStateRef.current = {
          mode: 'item',
          item: selectedItem,
          startDist: dist,
          startAngle: angle,
          origScale: targetLayer.scale,
          origRotation: targetLayer.rotation,
          origPanX: 0,
          origPanY: 0,
          startCenterX: cx,
          startCenterY: cy,
        };
      } else {
        pushHistory();
        pinchStateRef.current = {
          mode: 'media',
          startDist: dist,
          startAngle: angle,
          origScale: zoom,
          origRotation: rotation,
          origPanX: panOffset.x,
          origPanY: panOffset.y,
          startCenterX: cx,
          startCenterY: cy,
        };
      }
    }
  };

  const handleStageTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStateRef.current) {
      e.preventDefault();
      const pinch = pinchStateRef.current;
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const angle = getTouchAngleDeg(e.touches[0], e.touches[1]);

      if (pinch.mode === 'item' && pinch.item) {
        const nextScale = Math.max(
          0.45,
          Math.min(3.4, pinch.origScale * (dist / pinch.startDist))
        );
        const nextRotation = pinch.origRotation + (angle - pinch.startAngle);

        if (pinch.item.type === 'text') {
          setTextLayers((prev) =>
            prev.map((l) =>
              l.id === pinch.item?.id
                ? { ...l, scale: nextScale, rotation: nextRotation }
                : l
            )
          );
        } else {
          setStickerLayers((prev) =>
            prev.map((l) =>
              l.id === pinch.item?.id
                ? { ...l, scale: nextScale, rotation: nextRotation }
                : l
            )
          );
        }
      } else if (pinch.mode === 'media') {
        const nextZoom = Math.max(
          0.6,
          Math.min(3.5, pinch.origScale * (dist / pinch.startDist))
        );
        setZoom(Number(nextZoom.toFixed(3)));
        const stage = stageRef.current;
        if (stage) {
          const rect = stage.getBoundingClientRect();
          const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          const dxPct = ((cx - pinch.startCenterX) / Math.max(1, rect.width)) * 100;
          const dyPct = ((cy - pinch.startCenterY) / Math.max(1, rect.height)) * 100;
          setPanOffset({
            x: Math.max(-45, Math.min(45, pinch.origPanX + dxPct)),
            y: Math.max(-45, Math.min(45, pinch.origPanY + dyPct)),
          });
        }
      }
    }
  };

  const handleStageTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchStateRef.current = null;
    }
  };

  const handleStageWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (activeTab === 'draw' || activeTab === 'crop') return;
    if (Math.abs(e.deltaY) < 1) return;
    const factor = e.deltaY < 0 ? 1.06 : 0.94;
    setZoom((prev) => Number(Math.max(0.6, Math.min(3.5, prev * factor)).toFixed(3)));
  };

  // Helper to update selected item scale / rotation / delete
  const adjustSelectedItem = (patch: { scaleDelta?: number; rotDelta?: number }) => {
    if (!selectedItem) return;
    pushHistory();
    if (selectedItem.type === 'text') {
      setTextLayers((prev) =>
        prev.map((l) =>
          l.id === selectedItem.id
            ? {
                ...l,
                scale: Math.max(0.5, Math.min(3.4, l.scale + (patch.scaleDelta ?? 0))),
                rotation: l.rotation + (patch.rotDelta ?? 0),
              }
            : l
        )
      );
    } else {
      setStickerLayers((prev) =>
        prev.map((l) =>
          l.id === selectedItem.id
            ? {
                ...l,
                scale: Math.max(0.5, Math.min(3.4, l.scale + (patch.scaleDelta ?? 0))),
                rotation: l.rotation + (patch.rotDelta ?? 0),
              }
            : l
        )
      );
    }
  };

  const deleteSpecificItem = (item: NonNullable<SelectedItemRef>) => {
    pushHistory();
    if (item.type === 'text') {
      setTextLayers((prev) => prev.filter((l) => l.id !== item.id));
      if (editingTextId === item.id) {
        setEditingTextId(null);
        setTextDraft('');
      }
    } else {
      setStickerLayers((prev) => prev.filter((l) => l.id !== item.id));
    }
    setSelectedItem((prev) => (prev && prev.id === item.id ? null : prev));
  };

  const deleteSelectedItem = () => {
    if (!selectedItem) return;
    deleteSpecificItem(selectedItem);
  };

  // Live-sync target text layer when tweaking size/color/font in Text panel
  const activeTextTargetId =
    editingTextId ?? (selectedItem?.type === 'text' ? selectedItem.id : null);

  useEffect(() => {
    if (selectedItem?.type !== 'text') return;
    const found = textLayers.find((l) => l.id === selectedItem.id);
    if (!found) return;
    setTextFontSize(Math.max(14, Math.min(56, Math.round(found.scale * 24))));
    setTextColor(found.color);
    setTextFontId(found.fontId);
    setTextBgStyle(found.bgStyle);
  }, [selectedItem, textLayers]);

  const handleTextFontSizeChange = (nextPx: number) => {
    const clampedPx = Math.max(14, Math.min(56, nextPx));
    setTextFontSize(clampedPx);
    if (activeTextTargetId) {
      const nextScale = Number((clampedPx / 24).toFixed(3));
      setTextLayers((prev) =>
        prev.map((l) => (l.id === activeTextTargetId ? { ...l, scale: nextScale } : l))
      );
    }
  };

  const handleTextColorChange = (nextColor: string) => {
    setTextColor(nextColor);
    if (activeTextTargetId) {
      pushHistory();
      setTextLayers((prev) =>
        prev.map((l) => (l.id === activeTextTargetId ? { ...l, color: nextColor } : l))
      );
    }
  };

  const handleTextFontChange = (nextFontId: EditorFontId) => {
    setTextFontId(nextFontId);
    if (activeTextTargetId) {
      pushHistory();
      setTextLayers((prev) =>
        prev.map((l) => (l.id === activeTextTargetId ? { ...l, fontId: nextFontId } : l))
      );
    }
  };

  const handleCycleTextBgStyle = () => {
    const nextBg: 'none' | 'solid' | 'glass' =
      textBgStyle === 'none' ? 'glass' : textBgStyle === 'glass' ? 'solid' : 'none';
    setTextBgStyle(nextBg);
    if (activeTextTargetId) {
      pushHistory();
      setTextLayers((prev) =>
        prev.map((l) => (l.id === activeTextTargetId ? { ...l, bgStyle: nextBg } : l))
      );
    }
  };

  // Add / Save Text Layer
  const handleAddOrUpdateText = () => {
    const trimmed = textDraft.trim();
    if (!trimmed) return;
    pushHistory();
    const scaleFromSlider = Number((textFontSize / 24).toFixed(3));
    if (editingTextId) {
      setTextLayers((prev) =>
        prev.map((l) =>
          l.id === editingTextId
            ? {
                ...l,
                text: trimmed,
                fontId: textFontId,
                color: textColor,
                bgStyle: textBgStyle,
                scale: scaleFromSlider,
              }
            : l
        )
      );
      setEditingTextId(null);
      setTextDraft('');
      return;
    }

    const newId = `txt-${Date.now()}`;
    const newLayer: EditorTextLayer = {
      id: newId,
      text: trimmed,
      xPct: 50,
      yPct: 48,
      fontId: textFontId,
      color: textColor,
      bgStyle: textBgStyle,
      scale: scaleFromSlider,
      rotation: 0,
    };
    setTextLayers((prev) => [...prev, newLayer]);
    setSelectedItem({ type: 'text', id: newId });
    setTextDraft('');
  };

  const handleAddSticker = (kind: EditorStickerLayer['kind'], content: string) => {
    const clean = content.trim();
    if (!clean) return;
    pushHistory();
    const newId = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newSticker: EditorStickerLayer = {
      id: newId,
      kind,
      content: clean,
      xPct: 50 + (Math.random() * 14 - 7),
      yPct: 46 + (Math.random() * 14 - 7),
      scale: 1,
      rotation: 0,
    };
    setStickerLayers((prev) => [...prev, newSticker]);
    setSelectedItem({ type: 'sticker', id: newId });
  };

  // High-Resolution Canvas Baker (Applies manual cropRect + pan + zoom + overlays)
  const bakeCompositeCanvas = useCallback(
    (mode: 'full' | 'overlayOnly', maxDim = 2160): HTMLCanvasElement | null => {
      if (typeof document === 'undefined') return null;

      const mediaEl =
        mediaType === 'image' ? imgElementRef.current : videoElementRef.current;
      const srcW =
        mediaType === 'image'
          ? (mediaEl as HTMLImageElement | null)?.naturalWidth || naturalSize.w
          : (mediaEl as HTMLVideoElement | null)?.videoWidth || naturalSize.w;
      const srcH =
        mediaType === 'image'
          ? (mediaEl as HTMLImageElement | null)?.naturalHeight || naturalSize.h
          : (mediaEl as HTMLVideoElement | null)?.videoHeight || naturalSize.h;

      const safeW = Math.max(1, srcW);
      const safeH = Math.max(1, srcH);
      const isSwapped = rotation % 180 !== 0;
      const rotatedW = isSwapped ? safeH : safeW;
      const rotatedH = isSwapped ? safeW : safeH;

      const uncroppedRatio = getAspectRatioNumber(aspectId) ?? rotatedW / rotatedH;
      const croppedRatio = isCropCustomized(cropRect)
        ? uncroppedRatio * (cropRect.w / Math.max(0.05, cropRect.h))
        : uncroppedRatio;

      let outW = maxDim;
      let outH = Math.round(maxDim / croppedRatio);
      if (outH > maxDim) {
        outH = maxDim;
        outW = Math.round(maxDim * croppedRatio);
      }
      outW = Math.max(2, outW);
      outH = Math.max(2, outH);

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const cssFilterStr = buildCompositeCssFilter(filterId, adjustments, magicHdEnhance);

      if (mode === 'full' && mediaEl) {
        // Render full uncropped frame onto temp canvas first so cropRect slices cleanly
        const tempW = Math.max(2, Math.round(outW / Math.max(0.05, cropRect.w)));
        const tempH = Math.max(2, Math.round(outH / Math.max(0.05, cropRect.h)));
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = tempW;
        tempCanvas.height = tempH;
        const tctx = tempCanvas.getContext('2d');

        if (tctx) {
          tctx.fillStyle = '#09090B';
          tctx.fillRect(0, 0, tempW, tempH);

          const panPxX = (panOffset.x / 100) * tempW;
          const panPxY = (panOffset.y / 100) * tempH;

          if (blurFill) {
            tctx.save();
            if ('filter' in tctx) {
              tctx.filter = 'blur(38px) brightness(0.72)';
            }
            const coverScale = Math.max(tempW / rotatedW, tempH / rotatedH) * 1.12;
            tctx.translate(tempW / 2, tempH / 2);
            tctx.rotate((rotation * Math.PI) / 180);
            if (flipped) tctx.scale(-1, 1);
            tctx.drawImage(
              mediaEl,
              (-safeW * coverScale) / 2,
              (-safeH * coverScale) / 2,
              safeW * coverScale,
              safeH * coverScale
            );
            tctx.restore();
          }

          tctx.save();
          if ('filter' in tctx && cssFilterStr !== 'none') {
            tctx.filter = cssFilterStr;
          }
          const baseFitScale = blurFill
            ? Math.min(tempW / rotatedW, tempH / rotatedH)
            : Math.max(tempW / rotatedW, tempH / rotatedH);
          const drawScale = baseFitScale * zoom;
          tctx.translate(tempW / 2 + panPxX, tempH / 2 + panPxY);
          tctx.rotate((rotation * Math.PI) / 180);
          if (flipped) tctx.scale(-1, 1);
          tctx.drawImage(
            mediaEl,
            (-safeW * drawScale) / 2,
            (-safeH * drawScale) / 2,
            safeW * drawScale,
            safeH * drawScale
          );
          tctx.restore();

          ctx.drawImage(
            tempCanvas,
            cropRect.x * tempW,
            cropRect.y * tempH,
            cropRect.w * tempW,
            cropRect.h * tempH,
            0,
            0,
            outW,
            outH
          );
        }

        // Vignette overlay over cropped viewport
        const vig = getEffectiveVignette(filterId, adjustments);
        if (vig > 0) {
          const grad = ctx.createRadialGradient(
            outW / 2,
            outH / 2,
            Math.min(outW, outH) * 0.28,
            outW / 2,
            outH / 2,
            Math.max(outW, outH) * 0.72
          );
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${(vig / 100) * 0.85})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, outW, outH);
        }
      }

      // Decorative Frame
      const minSide = Math.min(outW, outH);
      if (frameId === 'classic_white') {
        const bw = minSide * 0.036;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = bw * 2;
        ctx.strokeRect(0, 0, outW, outH);
      } else if (frameId === 'polaroid') {
        const side = minSide * 0.045;
        const bottom = minSide * 0.14;
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, outW, side);
        ctx.fillRect(0, 0, side, outH);
        ctx.fillRect(outW - side, 0, side, outH);
        ctx.fillRect(0, outH - bottom, outW, bottom);
        ctx.fillStyle = '#475569';
        ctx.font = `700 ${Math.round(minSide * 0.03)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Social India', outW / 2, outH - bottom / 2);
      } else if (frameId === 'film_strip') {
        const bar = minSide * 0.065;
        ctx.fillStyle = '#09090B';
        ctx.fillRect(0, 0, outW, bar);
        ctx.fillRect(0, outH - bar, outW, bar);
        ctx.fillStyle = '#E2E8F0';
        const holeW = bar * 0.45;
        const holeH = bar * 0.52;
        const step = holeW * 1.9;
        for (let hx = step * 0.4; hx < outW - holeW; hx += step) {
          drawRoundedRectPath(ctx, hx, (bar - holeH) / 2, holeW, holeH, holeW * 0.2);
          ctx.fill();
          drawRoundedRectPath(
            ctx,
            hx,
            outH - bar + (bar - holeH) / 2,
            holeW,
            holeH,
            holeW * 0.2
          );
          ctx.fill();
        }
      } else if (frameId === 'royal_gold') {
        const inset = minSide * 0.025;
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = minSide * 0.012;
        ctx.strokeRect(inset, inset, outW - inset * 2, outH - inset * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
        ctx.lineWidth = minSide * 0.004;
        ctx.strokeRect(inset * 1.7, inset * 1.7, outW - inset * 3.4, outH - inset * 3.4);
      } else if (frameId === 'neon_blue') {
        ctx.save();
        ctx.strokeStyle = '#3B82F6';
        ctx.shadowColor = '#60A5FA';
        ctx.shadowBlur = minSide * 0.035;
        ctx.lineWidth = minSide * 0.024;
        ctx.strokeRect(0, 0, outW, outH);
        ctx.restore();
      } else if (frameId === 'tricolor') {
        const grad = ctx.createLinearGradient(0, 0, outW, outH);
        grad.addColorStop(0, '#FF9933');
        grad.addColorStop(0.5, '#FFFFFF');
        grad.addColorStop(1, '#138808');
        ctx.strokeStyle = grad;
        ctx.lineWidth = minSide * 0.04;
        ctx.strokeRect(0, 0, outW, outH);
      }

      // Freehand Drawing Strokes
      for (const stroke of strokes) {
        if (stroke.points.length === 0) continue;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = (stroke.width / 360) * minSide;
        if (stroke.neon) {
          ctx.shadowColor = stroke.color;
          ctx.shadowBlur = ctx.lineWidth * 1.9;
        }
        ctx.beginPath();
        stroke.points.forEach((pt, idx) => {
          const px = pt.x * outW;
          const py = pt.y * outH;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        if (stroke.points.length === 1) {
          ctx.lineTo(stroke.points[0].x * outW + 0.1, stroke.points[0].y * outH + 0.1);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Stickers
      for (const stk of stickerLayers) {
        ctx.save();
        ctx.translate((stk.xPct / 100) * outW, (stk.yPct / 100) * outH);
        ctx.rotate((stk.rotation * Math.PI) / 180);
        ctx.scale(stk.scale, stk.scale);

        if (stk.kind === 'emoji') {
          const fontSize = Math.round(minSide * 0.14);
          ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(stk.content, 0, 0);
        } else {
          const fontSize = Math.round(minSide * 0.044);
          ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
          const prefix = stk.kind === 'location' ? '📍 ' : '';
          const label = `${prefix}${stk.content}`;
          const metrics = ctx.measureText(label);
          const padX = fontSize * 0.75;
          const boxW = metrics.width + padX * 2;
          const boxH = fontSize * 1.95;

          if (stk.kind === 'location') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
          } else {
            const g = ctx.createLinearGradient(-boxW / 2, 0, boxW / 2, 0);
            g.addColorStop(0, '#2563EB');
            g.addColorStop(1, '#7C3AED');
            ctx.fillStyle = g;
          }
          drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, boxH * 0.34);
          ctx.fill();

          ctx.fillStyle = stk.kind === 'location' ? '#0F172A' : '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 1);
        }
        ctx.restore();
      }

      // Styled Text Layers
      for (const layer of textLayers) {
        const fontMeta =
          EDITOR_FONTS.find((f) => f.id === layer.fontId) ?? EDITOR_FONTS[0];
        ctx.save();
        ctx.translate((layer.xPct / 100) * outW, (layer.yPct / 100) * outH);
        ctx.rotate((layer.rotation * Math.PI) / 180);
        ctx.scale(layer.scale, layer.scale);

        const fontSize = Math.round(minSide * 0.072);
        const italicStr = fontMeta.italic ? 'italic ' : '';
        ctx.font = `${italicStr}${fontMeta.fontWeight} ${fontSize}px ${fontMeta.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const lines = layer.text.split('\n');
        const lineHeight = fontSize * 1.24;
        const maxLineW = Math.max(
          ...lines.map((ln) => ctx.measureText(ln).width),
          fontSize
        );
        const boxW = maxLineW + fontSize * 0.85;
        const boxH = lines.length * lineHeight + fontSize * 0.55;

        if (layer.bgStyle === 'solid') {
          ctx.fillStyle = layer.color === '#0F172A' ? '#FFFFFF' : 'rgba(15, 23, 42, 0.9)';
          drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, fontSize * 0.32);
          ctx.fill();
        } else if (layer.bgStyle === 'glass') {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
          drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, fontSize * 0.32);
          ctx.fill();
        }

        if (fontMeta.neon) {
          ctx.shadowColor = layer.color;
          ctx.shadowBlur = fontSize * 0.45;
        } else if (layer.bgStyle === 'none') {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
          ctx.shadowBlur = fontSize * 0.22;
        }

        ctx.fillStyle = layer.color;
        const startY = -((lines.length - 1) * lineHeight) / 2;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, 0, startY + idx * lineHeight);
        });
        ctx.restore();
      }

      return canvas;
    },
    [
      mediaType,
      naturalSize.w,
      naturalSize.h,
      rotation,
      aspectId,
      cropRect,
      panOffset.x,
      panOffset.y,
      filterId,
      adjustments,
      magicHdEnhance,
      blurFill,
      flipped,
      zoom,
      frameId,
      strokes,
      stickerLayers,
      textLayers,
    ]
  );

  const canvasToFile = (
    canvas: HTMLCanvasElement,
    filename: string,
    mimeType: 'image/jpeg' | 'image/png',
    quality = 0.94
  ): Promise<File | null> =>
    new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          resolve(new File([blob], filename, { type: mimeType }));
        },
        mimeType,
        quality
      );
    });

  const handleSaveToGallery = async () => {
    if (!mediaSrc || isSavingGallery || isPublishing) return;
    setIsSavingGallery(true);
    try {
      if (mediaType === 'image') {
        const baked = bakeCompositeCanvas('full', 2160);
        const file = baked
          ? await canvasToFile(baked, `social-india-${Date.now()}.jpg`, 'image/jpeg', 0.95)
          : null;
        const downloadUrl = file ? URL.createObjectURL(file) : mediaSrc;
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `social-india-photo-${Date.now()}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (file) {
          window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
        }
        showNotice('Photo saved to gallery!');
      } else {
        const a = document.createElement('a');
        a.href = mediaSrc;
        a.download = `social-india-video-${Date.now()}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showNotice('Video saved to gallery!');
      }
    } catch {
      showNotice('Could not download media on this browser.');
    } finally {
      setIsSavingGallery(false);
    }
  };

  const handlePublishMedia = async () => {
    if (!mediaSrc || isPublishing || isSavingGallery) return;
    setIsPublishing(true);
    try {
      if (mediaType === 'image') {
        const exportMaxDim = mode === 'chat' ? (isHd ? 2560 : 1440) : 2160;
        const exportQuality = mode === 'chat' && !isHd ? 0.84 : 0.94;
        const baked = bakeCompositeCanvas('full', exportMaxDim);
        let exportFile: File | null = baked
          ? await canvasToFile(baked, `edited-${Date.now()}.jpg`, 'image/jpeg', exportQuality)
          : null;

        if (!exportFile && mediaFile instanceof File) {
          exportFile = mediaFile;
        } else if (!exportFile && mediaFile) {
          exportFile = new File([mediaFile], `photo-${Date.now()}.jpg`, {
            type: mediaFile.type || 'image/jpeg',
          });
        } else if (!exportFile) {
          const resp = await fetch(mediaSrc);
          const blob = await resp.blob();
          exportFile = new File([blob], `photo-${Date.now()}.jpg`, {
            type: blob.type || 'image/jpeg',
          });
        }

        const previewUrl = URL.createObjectURL(exportFile);
        await onPublish({
          file: exportFile,
          previewUrl,
          mediaType: 'image',
          caption: caption.trim(),
          destination,
          aspectId,
        });
      } else {
        let videoFile: File;
        if (mediaFile instanceof File) {
          videoFile = mediaFile;
        } else if (mediaFile) {
          videoFile = new File([mediaFile], `video-${Date.now()}.mp4`, {
            type: mediaFile.type || 'video/mp4',
          });
        } else {
          const resp = await fetch(mediaSrc);
          const blob = await resp.blob();
          videoFile = new File([blob], `video-${Date.now()}.mp4`, {
            type: blob.type || 'video/mp4',
          });
        }

        let posterUrl: string | undefined;
        try {
          if ((videoElementRef.current?.videoWidth ?? 0) > 0) {
            const posterCanvas = bakeCompositeCanvas('full', 720);
            if (posterCanvas) {
              posterUrl = posterCanvas.toDataURL('image/jpeg', 0.82);
            }
          }
        } catch {
          posterUrl = undefined;
        }

        let overlayDataUrl: string | undefined;
        const hasOverlayGraphics =
          frameId !== 'none' ||
          strokes.length > 0 ||
          stickerLayers.length > 0 ||
          textLayers.length > 0;
        if (hasOverlayGraphics) {
          try {
            const overlayCanvas = bakeCompositeCanvas('overlayOnly', 1080);
            if (overlayCanvas) {
              overlayDataUrl = overlayCanvas.toDataURL('image/png');
            }
          } catch {
            overlayDataUrl = undefined;
          }
        }

        const cssFilter = buildCompositeCssFilter(filterId, adjustments, magicHdEnhance);
        const hasTrim =
          trimStart > 0.05 || (videoDuration > 0 && trimEnd > 0 && trimEnd < videoDuration - 0.05);
        const hasCrop = isCropCustomized(cropRect);
        const hasZoomOrPan = Math.abs(zoom - 1) > 0.01 || Math.abs(panOffset.x) > 0.5 || Math.abs(panOffset.y) > 0.5;
        const hasVideoAudioOrSpeedEdits =
          hasTrim ||
          playbackRate !== 1 ||
          originalVolume !== 100 ||
          originalMuted ||
          musicTrackId !== null;

        const mediaEdits: MediaVisualEdits | undefined =
          cssFilter !== 'none' ||
          rotation !== 0 ||
          flipped ||
          aspectId !== 'free' ||
          blurFill ||
          effectiveVignette > 0 ||
          overlayDataUrl ||
          hasCrop ||
          hasZoomOrPan ||
          hasVideoAudioOrSpeedEdits
            ? {
                cssFilter: cssFilter !== 'none' ? cssFilter : undefined,
                rotation: rotation !== 0 ? rotation : undefined,
                flipped: flipped || undefined,
                aspectId: aspectId !== 'free' ? aspectId : undefined,
                blurFill: blurFill || undefined,
                frameId: frameId !== 'none' ? frameId : undefined,
                vignette: effectiveVignette > 0 ? effectiveVignette : undefined,
                overlayDataUrl,
                trimStart: hasTrim ? trimStart : undefined,
                trimEnd: hasTrim ? trimEnd : undefined,
                playbackRate: playbackRate !== 1 ? playbackRate : undefined,
                originalVolume: originalVolume !== 100 ? originalVolume : undefined,
                originalMuted: originalMuted || undefined,
                musicTrackId: musicTrackId ?? undefined,
                musicTrackTitle: musicTrackTitle || undefined,
                musicVolume: musicTrackId ? musicVolume : undefined,
                customMusicUrl: musicTrackId === 'custom' ? customMusicUrl : undefined,
                cropRect: hasCrop ? cropRect : undefined,
                zoom: hasZoomOrPan ? zoom : undefined,
                panX: hasZoomOrPan ? panOffset.x : undefined,
                panY: hasZoomOrPan ? panOffset.y : undefined,
              }
            : undefined;

        await onPublish({
          file: videoFile,
          previewUrl: mediaSrc,
          mediaType: 'video',
          caption: caption.trim(),
          destination,
          aspectId,
          posterUrl,
          mediaEdits,
        });
      }
      bgAudioRef.current?.pause();
      videoElementRef.current?.pause();
      onClose();
    } catch {
      showNotice('Upload failed. Please try again.');
    } finally {
      setIsPublishing(false);
    }
  };

  if (!isOpen || !mediaSrc || typeof document === 'undefined') return null;

  const locationOptions =
    userCity && !LOCATION_STICKER_PRESETS.includes(userCity)
      ? [userCity, ...LOCATION_STICKER_PRESETS]
      : LOCATION_STICKER_PRESETS;

  const selectedTextLayer =
    selectedItem?.type === 'text'
      ? textLayers.find((l) => l.id === selectedItem.id) ?? null
      : null;

  const adjustmentList: {
    key: AdjustmentKey;
    label: string;
    min: number;
    max: number;
    defaultVal: number;
    unit: string;
  }[] = [
    { key: 'brightness', label: 'Brightness', min: -100, max: 100, defaultVal: 0, unit: '' },
    { key: 'contrast', label: 'Contrast', min: -100, max: 100, defaultVal: 0, unit: '' },
    { key: 'saturation', label: 'Saturation', min: -100, max: 100, defaultVal: 0, unit: '' },
    { key: 'warmth', label: 'Warmth', min: -100, max: 100, defaultVal: 0, unit: '' },
    { key: 'vignette', label: 'Vignette', min: 0, max: 100, defaultVal: 0, unit: '%' },
  ];

  const activeAdjustment =
    adjustmentList.find((a) => a.key === activeAdjKey) ?? adjustmentList[0];

  const rightRailTools: { id: EditorToolTab; label: string; icon: typeof Sparkles }[] =
    mediaType === 'video'
      ? [
          { id: 'text', label: 'Text', icon: Type },
          { id: 'crop', label: 'Crop', icon: Crop },
          { id: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
          { id: 'filters', label: 'Filter', icon: Sparkles },
          { id: 'audio', label: 'Music', icon: Music2 },
          { id: 'trim', label: 'Trim', icon: Scissors },
          { id: 'speed', label: 'Speed', icon: Gauge },
          { id: 'draw', label: 'Draw', icon: Pencil },
          { id: 'stickers', label: 'Stickers', icon: Smile },
        ]
      : [
          { id: 'text', label: 'Text', icon: Type },
          { id: 'crop', label: 'Crop', icon: Crop },
          { id: 'adjust', label: 'Adjust', icon: SlidersHorizontal },
          { id: 'filters', label: 'Filter', icon: Sparkles },
          { id: 'draw', label: 'Draw', icon: Pencil },
          { id: 'stickers', label: 'Stickers', icon: Smile },
        ];

  const activeToolMeta = rightRailTools.find((t) => t.id === activeTab) ?? null;

  const formatSignedValue = (val: number, min: number, unit: string) => {
    if (min < 0 && val > 0) return `+${val}${unit}`;
    return `${val}${unit}`;
  };

  const mediaTransform = `translate(${panOffset.x}%, ${panOffset.y}%) rotate(${rotation}deg) scaleX(${
    flipped ? -1 : 1
  }) scale(${zoom})`;

  const cropAppliedActive = activeTab !== 'crop' && isCropCustomized(cropRect);
  const mediaViewportStyle = cropAppliedActive
    ? {
        left: `${-(cropRect.x / Math.max(0.05, cropRect.w)) * 100}%`,
        top: `${-(cropRect.y / Math.max(0.05, cropRect.h)) * 100}%`,
        width: `${(1 / Math.max(0.05, cropRect.w)) * 100}%`,
        height: `${(1 / Math.max(0.05, cropRect.h)) * 100}%`,
      }
    : {
        left: '0%',
        top: '0%',
        width: '100%',
        height: '100%',
      };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo and Video Editor Studio"
      data-no-close-swipe="true"
      style={{ zIndex: 10025 }}
      className="fixed inset-0 z-[10025] h-[100dvh] w-full bg-black text-white flex flex-col overflow-hidden select-none"
    >
      {/* Frosted Dark-Glass Top Action Header */}
      <header className="shrink-0 bg-zinc-950/75 backdrop-blur-md border-b border-white/12 px-2.5 sm:px-5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.48)]">
        <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isPublishing}
              onClick={onClose}
              aria-label="Close editor"
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-45 border border-white/10 text-white flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Close</span>
            </button>

            <button
              type="button"
              disabled={historyCount === 0 || isPublishing}
              onClick={handleUndo}
              aria-label="Undo"
              className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 border border-white/10 text-white flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
              <span className="hidden md:inline">Undo</span>
            </button>

            <button
              type="button"
              disabled={isPublishing}
              onClick={handleResetAll}
              aria-label="Reset edits"
              className="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-45 border border-white/10 text-white/90 flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Destination Switch (Post vs Story — hidden in chat mode) */}
            {mode !== 'chat' && (
              <div className="hidden sm:inline-flex items-center p-0.5 rounded-xl bg-white/10 border border-white/12">
                <button
                  type="button"
                  onClick={() => setDestination('post')}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    destination === 'post' ? 'bg-white text-slate-950' : 'text-white/75'
                  }`}
                >
                  Post
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pushHistory();
                    setDestination('story');
                    setAspectId('9:16');
                    setCropRect(DEFAULT_CROP_RECT);
                    setBlurFill(true);
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    destination === 'story' ? 'bg-white text-slate-950' : 'text-white/75'
                  }`}
                >
                  Story 9:16
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={!isLoaded || isSavingGallery || isPublishing}
              onClick={handleSaveToGallery}
              aria-label="Save to Gallery"
              className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-45 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {isSavingGallery ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4 text-emerald-400" />
              )}
              <span className="hidden sm:inline">Save</span>
            </button>

            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublishMedia}
              className="min-h-[38px] px-4 rounded-xl btn-royal-glow disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPublishing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : mode === 'chat' ? (
                <Check className="w-4 h-4" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>
                {isPublishing
                  ? mode === 'chat'
                    ? 'Applying...'
                    : 'Publishing...'
                  : mode === 'chat'
                  ? 'Done'
                  : destination === 'story'
                  ? 'Add to Story'
                  : 'Post Now'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Quick Top Studio Controls Row (Frosted Dark-Glass) */}
      <div className="shrink-0 bg-zinc-950/55 backdrop-blur-md border-b border-white/10 px-2.5 py-1.5 flex items-center justify-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => {
            pushHistory();
            setMagicHdEnhance((prev) => !prev);
          }}
          className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
            magicHdEnhance
              ? 'btn-royal-glow'
              : 'bg-white/10 hover:bg-white/18 border border-white/12 text-white/90'
          }`}
        >
          <Wand2 className="w-3 h-3 text-amber-300" />
          <span>Magic HD</span>
        </button>

        <button
          type="button"
          onClick={() => {
            pushHistory();
            setBlurFill((prev) => !prev);
          }}
          className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
            blurFill
              ? 'btn-royal-glow'
              : 'bg-white/10 hover:bg-white/18 border border-white/12 text-white/85'
          }`}
        >
          <span>Blur Fill: {blurFill ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onPointerDown={() => setIsCompareOriginal(true)}
          onPointerUp={() => setIsCompareOriginal(false)}
          onPointerLeave={() => setIsCompareOriginal(false)}
          onPointerCancel={() => setIsCompareOriginal(false)}
          className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/18 border border-white/12 text-white/90 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
        >
          <Eye className="w-3 h-3" />
          <span>Compare</span>
        </button>

        {mediaType === 'video' && (
          <>
            <button
              type="button"
              onClick={() => {
                const v = videoElementRef.current;
                const bv = blurVideoElementRef.current;
                const a = bgAudioRef.current;
                if (!v) return;
                if (v.paused) {
                  if (v.currentTime < trimStart || (trimEnd > trimStart && v.currentTime >= trimEnd)) {
                    v.currentTime = trimStart;
                    if (bv) bv.currentTime = trimStart;
                  }
                  v.playbackRate = playbackRate;
                  v.play().catch(() => {});
                  bv?.play().catch(() => {});
                  if (a && activeMusicSrc) a.play().catch(() => {});
                  setIsVideoPaused(false);
                } else {
                  v.pause();
                  bv?.pause();
                  a?.pause();
                  setIsVideoPaused(true);
                }
              }}
              aria-label={isVideoPaused ? 'Play video' : 'Pause video'}
              className="min-h-[32px] min-w-[32px] px-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/12 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              {isVideoPaused ? (
                <Play className="w-3.5 h-3.5 fill-white" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                pushHistory();
                setOriginalMuted((prev) => !prev);
              }}
              aria-label={originalMuted ? 'Unmute video' : 'Mute video'}
              className="min-h-[32px] min-w-[32px] px-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/12 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              {originalMuted || originalVolume === 0 ? (
                <VolumeX className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            {playbackRate !== 1 && (
              <button
                type="button"
                onClick={() => toggleToolTab('speed')}
                className="min-h-[32px] px-2 rounded-xl bg-blue-600/35 border border-blue-400/40 text-blue-200 text-[11px] font-extrabold tabular-nums cursor-pointer"
              >
                {playbackRate}x
              </button>
            )}

            {musicTrackId && (
              <button
                type="button"
                onClick={() => toggleToolTab('audio')}
                className="min-h-[32px] px-2 rounded-xl bg-purple-600/35 border border-purple-400/40 text-purple-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer max-w-[125px] truncate"
              >
                <Music2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{musicTrackTitle}</span>
              </button>
            )}
          </>
        )}

        {/* Mobile Story/Post quick toggle */}
        {mode !== 'chat' && (
          <button
            type="button"
            onClick={() => {
              pushHistory();
              const nextDest = destination === 'story' ? 'post' : 'story';
              setDestination(nextDest);
              if (nextDest === 'story') {
                setAspectId('9:16');
                setCropRect(DEFAULT_CROP_RECT);
                setBlurFill(true);
              }
            }}
            className="sm:hidden min-h-[32px] px-2.5 py-1 rounded-xl bg-white/10 border border-white/12 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
          >
            {destination === 'story' ? 'Story 9:16' : 'Post'}
          </button>
        )}
      </div>

      {/* Full-Bleed Edge-to-Edge Studio Stage + Floating Right-Side Vertical Creator Toolbar */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
        {/* Ambient Full-Screen Backdrop Eliminates Harsh Outer Black Margins */}
        {mediaType === 'image' ? (
          <img
            src={mediaSrc}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-35"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-900/40 via-black to-slate-900/40"
          />
        )}

        {/* 100% Width & Height Live Preview Canvas Area */}
        <div
          ref={stageWrapRef}
          onClick={() => {
            setSelectedItem(null);
            if (isCaptionExpanded) {
              collapseCaptionEditor();
            }
          }}
          className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
            activeTab === 'crop' ? 'pr-[62px]' : ''
          }`}
        >
          <div
            ref={stageRef}
            onPointerDown={handleStagePointerDown}
            onTouchStart={handleStageTouchStart}
            onTouchMove={handleStageTouchMove}
            onTouchEnd={handleStageTouchEnd}
            onWheel={handleStageWheel}
            style={{ width: `${stageBox.width}px`, height: `${stageBox.height}px` }}
            className="relative overflow-hidden bg-black shadow-2xl shrink-0 touch-none"
          >
            {/* Cropped / Positioned Media Viewport */}
            <div style={mediaViewportStyle} className="absolute overflow-hidden">
              {/* Layer 0: Optional Blurred Background Fill */}
              {blurFill &&
                (mediaType === 'image' ? (
                  <img
                    src={mediaSrc}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-75"
                  />
                ) : (
                  <video
                    ref={blurVideoElementRef}
                    src={mediaSrc}
                    muted
                    loop
                    autoPlay
                    playsInline
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-75"
                  />
                ))}

              {/* Layer 1: Primary Media (Supports direct finger Pan & Pinch-Zoom) */}
              {mediaType === 'image' ? (
                <img
                  ref={imgElementRef}
                  src={mediaSrc}
                  alt="Editing media preview"
                  draggable={false}
                  crossOrigin={mediaSrc.startsWith('http') ? 'anonymous' : undefined}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setNaturalSize({
                      w: img.naturalWidth || 1080,
                      h: img.naturalHeight || 1080,
                    });
                    setIsLoaded(true);
                  }}
                  style={{
                    filter: compositeCssFilter,
                    transform: mediaTransform,
                  }}
                  className={`w-full h-full ${
                    blurFill ? 'object-contain' : 'object-cover'
                  }`}
                />
              ) : (
                <video
                  ref={videoElementRef}
                  src={mediaSrc}
                  loop
                  autoPlay
                  playsInline
                  muted={originalMuted || originalVolume === 0}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 10;
                    setNaturalSize({
                      w: v.videoWidth || 1080,
                      h: v.videoHeight || 1920,
                    });
                    setVideoDuration(dur);
                    setTrimEnd((prev) => (prev > 0 ? Math.min(prev, dur) : dur));
                    v.playbackRate = playbackRate;
                    v.volume = Math.max(0, Math.min(1, originalVolume / 100));
                    setIsLoaded(true);
                  }}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    const cur = v.currentTime;
                    setVideoCurrentTime(cur);
                    const effectiveEnd = trimEnd > trimStart ? trimEnd : videoDuration;
                    if (effectiveEnd > 0 && (cur < trimStart - 0.06 || cur >= effectiveEnd - 0.04)) {
                      v.currentTime = trimStart;
                      if (blurVideoElementRef.current) {
                        blurVideoElementRef.current.currentTime = trimStart;
                      }
                    }
                  }}
                  style={{
                    filter: compositeCssFilter,
                    transform: mediaTransform,
                  }}
                  className={`w-full h-full ${
                    blurFill ? 'object-contain' : 'object-cover'
                  }`}
                />
              )}
            </div>

            {/* Hidden Synced Background Music Player */}
            {mediaType === 'video' && (
              <audio ref={bgAudioRef} src={activeMusicSrc ?? undefined} loop preload="auto" />
            )}

            {/* Layer 2: Vignette Overlay */}
            {effectiveVignette > 0 && (
              <div
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(0,0,0,${
                    (effectiveVignette / 100) * 0.85
                  }) 100%)`,
                }}
                className="pointer-events-none absolute inset-0"
              />
            )}

            {/* Layer 3: Decorative Frames */}
            {!isCompareOriginal && frameId === 'classic_white' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border-[10px] border-white"
              />
            )}
            {!isCompareOriginal && frameId === 'polaroid' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border-t-[12px] border-x-[12px] border-b-[38px] border-slate-50 flex items-end justify-center"
              >
                <span className="translate-y-[29px] text-xs font-bold text-slate-600 tracking-wide">
                  Social India
                </span>
              </div>
            )}
            {!isCompareOriginal && frameId === 'film_strip' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border-y-[18px] border-zinc-950 flex flex-col justify-between"
              >
                <div className="-mt-[14px] flex justify-around px-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="w-2.5 h-2.5 rounded-[2px] bg-slate-200" />
                  ))}
                </div>
                <div className="-mb-[14px] flex justify-around px-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span key={i} className="w-2.5 h-2.5 rounded-[2px] bg-slate-200" />
                  ))}
                </div>
              </div>
            )}
            {!isCompareOriginal && frameId === 'royal_gold' && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 border-2 border-amber-400 ring-1 ring-amber-200/70 ring-inset"
              />
            )}
            {!isCompareOriginal && frameId === 'neon_blue' && (
              <div
                aria-hidden="true"
                style={{ boxShadow: 'inset 0 0 18px #3b82f6, inset 0 0 6px #93c5fd' }}
                className="pointer-events-none absolute inset-0 border-[4px] border-blue-500"
              />
            )}
            {!isCompareOriginal && frameId === 'tricolor' && (
              <div
                aria-hidden="true"
                style={{
                  padding: '7px',
                  background:
                    'linear-gradient(135deg, #FF9933 0%, #FFFFFF 50%, #138808 100%)',
                  WebkitMask:
                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                }}
                className="pointer-events-none absolute inset-0"
              />
            )}

            {/* Layer 4: Freehand Drawing Canvas */}
            <canvas
              ref={drawCanvasRef}
              onPointerDown={handleDrawPointerDown}
              onPointerMove={handleDrawPointerMove}
              onPointerUp={handleDrawPointerEnd}
              onPointerCancel={handleDrawPointerEnd}
              className={`absolute inset-0 w-full h-full touch-none ${
                activeTab === 'draw' ? 'cursor-crosshair z-20' : 'pointer-events-none z-10'
              }`}
            />

            {/* Layer 5: Draggable / Pinch-Resizable Stickers & Styled Text */}
            {!isCompareOriginal &&
              stickerLayers.map((stk) => {
                const isSelected =
                  selectedItem?.type === 'sticker' && selectedItem.id === stk.id;
                return (
                  <div
                    key={stk.id}
                    onPointerDown={(e) =>
                      startOverlayDrag(e, { type: 'sticker', id: stk.id }, stk.xPct, stk.yPct)
                    }
                    onTouchStart={() => setSelectedItem({ type: 'sticker', id: stk.id })}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItem({ type: 'sticker', id: stk.id });
                    }}
                    style={{
                      left: `${stk.xPct}%`,
                      top: `${stk.yPct}%`,
                      transform: `translate(-50%, -50%) rotate(${stk.rotation}deg) scale(${stk.scale})`,
                    }}
                    className={`absolute z-30 cursor-grab active:cursor-grabbing touch-none ${
                      isSelected ? 'ring-2 ring-dashed ring-white rounded-xl p-1' : ''
                    }`}
                  >
                    {isSelected && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSpecificItem({ type: 'sticker', id: stk.id });
                        }}
                        aria-label="Remove sticker"
                        className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-red-600 hover:bg-red-500 text-white border-2 border-white shadow-lg flex items-center justify-center cursor-pointer z-40"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {stk.kind === 'emoji' ? (
                      <span className="text-4xl sm:text-5xl leading-none drop-shadow-md block">
                        {stk.content}
                      </span>
                    ) : stk.kind === 'location' ? (
                      <div className="px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 text-xs sm:text-sm font-extrabold shadow-lg flex items-center gap-1.5 whitespace-nowrap">
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        <span>{stk.content}</span>
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs sm:text-sm font-extrabold shadow-lg flex items-center gap-1 whitespace-nowrap">
                        <span>{stk.content}</span>
                      </div>
                    )}
                  </div>
                );
              })}

            {!isCompareOriginal &&
              textLayers.map((layer) => {
                const fontMeta =
                  EDITOR_FONTS.find((f) => f.id === layer.fontId) ?? EDITOR_FONTS[0];
                const isSelected =
                  selectedItem?.type === 'text' && selectedItem.id === layer.id;
                return (
                  <div
                    key={layer.id}
                    onPointerDown={(e) =>
                      startOverlayDrag(
                        e,
                        { type: 'text', id: layer.id },
                        layer.xPct,
                        layer.yPct
                      )
                    }
                    onTouchStart={() => setSelectedItem({ type: 'text', id: layer.id })}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItem({ type: 'text', id: layer.id });
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      openToolTab('text');
                      setEditingTextId(layer.id);
                      setTextDraft(layer.text);
                      setTextFontId(layer.fontId);
                      setTextColor(layer.color);
                      setTextBgStyle(layer.bgStyle);
                      setTextFontSize(
                        Math.max(14, Math.min(56, Math.round(layer.scale * 24)))
                      );
                    }}
                    style={{
                      left: `${layer.xPct}%`,
                      top: `${layer.yPct}%`,
                      transform: `translate(-50%, -50%) rotate(${layer.rotation}deg) scale(${layer.scale})`,
                      fontFamily: fontMeta.fontFamily,
                      fontWeight: fontMeta.fontWeight,
                      fontStyle: fontMeta.italic ? 'italic' : 'normal',
                      color: layer.color,
                      textShadow: fontMeta.neon
                        ? `0 0 12px ${layer.color}, 0 0 24px ${layer.color}`
                        : layer.bgStyle === 'none'
                        ? '0 2px 8px rgba(0,0,0,0.85)'
                        : 'none',
                    }}
                    className={`absolute z-30 px-2.5 py-1 rounded-xl text-xl sm:text-2xl text-center leading-tight whitespace-pre-wrap max-w-[85%] cursor-grab active:cursor-grabbing touch-none ${
                      layer.bgStyle === 'solid'
                        ? layer.color === '#0F172A'
                          ? 'bg-white'
                          : 'bg-slate-900/90'
                        : layer.bgStyle === 'glass'
                        ? 'bg-black/50 backdrop-blur-xs'
                        : ''
                    } ${isSelected ? 'ring-2 ring-dashed ring-white' : ''}`}
                  >
                    {isSelected && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSpecificItem({ type: 'text', id: layer.id });
                        }}
                        aria-label="Remove text layer"
                        className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-red-600 hover:bg-red-500 text-white border-2 border-white shadow-lg flex items-center justify-center cursor-pointer z-40"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {layer.text}
                  </div>
                );
              })}

            {/* Layer 6: Interactive Manual Drag Crop Frame (Corner & Edge Handles) */}
            {activeTab === 'crop' && (
              <div
                onPointerDown={(e) => startCropDrag(e, 'move')}
                style={{
                  left: `${cropRect.x * 100}%`,
                  top: `${cropRect.y * 100}%`,
                  width: `${cropRect.w * 100}%`,
                  height: `${cropRect.h * 100}%`,
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.62)',
                }}
                className="absolute z-40 border-2 border-white cursor-move touch-none"
              >
                {/* Rule-of-thirds gridlines */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div key={idx} className="border border-white/25" />
                  ))}
                </div>

                {/* Corner Handles (tl, tr, bl, br) */}
                <div
                  role="slider"
                  aria-label="Top-left crop handle"
                  aria-valuenow={Math.round(cropRect.x * 100)}
                  onPointerDown={(e) => startCropDrag(e, 'tl')}
                  className="absolute -top-3 -left-3 w-7 h-7 flex items-center justify-center cursor-nwse-resize touch-none"
                >
                  <span className="w-4 h-4 border-t-[3.5px] border-l-[3.5px] border-blue-400 rounded-tl-sm drop-shadow" />
                </div>
                <div
                  role="slider"
                  aria-label="Top-right crop handle"
                  aria-valuenow={Math.round((cropRect.x + cropRect.w) * 100)}
                  onPointerDown={(e) => startCropDrag(e, 'tr')}
                  className="absolute -top-3 -right-3 w-7 h-7 flex items-center justify-center cursor-nesw-resize touch-none"
                >
                  <span className="w-4 h-4 border-t-[3.5px] border-r-[3.5px] border-blue-400 rounded-tr-sm drop-shadow" />
                </div>
                <div
                  role="slider"
                  aria-label="Bottom-left crop handle"
                  aria-valuenow={Math.round((cropRect.y + cropRect.h) * 100)}
                  onPointerDown={(e) => startCropDrag(e, 'bl')}
                  className="absolute -bottom-3 -left-3 w-7 h-7 flex items-center justify-center cursor-nesw-resize touch-none"
                >
                  <span className="w-4 h-4 border-b-[3.5px] border-l-[3.5px] border-blue-400 rounded-bl-sm drop-shadow" />
                </div>
                <div
                  role="slider"
                  aria-label="Bottom-right crop handle"
                  aria-valuenow={Math.round(cropRect.w * 100)}
                  onPointerDown={(e) => startCropDrag(e, 'br')}
                  className="absolute -bottom-3 -right-3 w-7 h-7 flex items-center justify-center cursor-nwse-resize touch-none"
                >
                  <span className="w-4 h-4 border-b-[3.5px] border-r-[3.5px] border-blue-400 rounded-br-sm drop-shadow" />
                </div>

                {/* Edge Handles (t, r, b, l) */}
                <div
                  onPointerDown={(e) => startCropDrag(e, 't')}
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-10 h-5 flex items-center justify-center cursor-ns-resize touch-none"
                >
                  <span className="w-6 h-1 rounded-full bg-white shadow" />
                </div>
                <div
                  onPointerDown={(e) => startCropDrag(e, 'b')}
                  className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-10 h-5 flex items-center justify-center cursor-ns-resize touch-none"
                >
                  <span className="w-6 h-1 rounded-full bg-white shadow" />
                </div>
                <div
                  onPointerDown={(e) => startCropDrag(e, 'l')}
                  className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-10 flex items-center justify-center cursor-ew-resize touch-none"
                >
                  <span className="w-1 h-6 rounded-full bg-white shadow" />
                </div>
                <div
                  onPointerDown={(e) => startCropDrag(e, 'r')}
                  className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-10 flex items-center justify-center cursor-ew-resize touch-none"
                >
                  <span className="w-1 h-6 rounded-full bg-white shadow" />
                </div>
              </div>
            )}
          </div>

          {/* Selected Text / Sticker Floating Action Bar */}
          {selectedItem && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-40 px-2.5 py-1.5 rounded-2xl bg-[#18181D]/95 border border-white/15 shadow-2xl flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => adjustSelectedItem({ scaleDelta: -0.15 })}
                aria-label="Shrink selected item"
                className="min-h-[34px] min-w-[34px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => adjustSelectedItem({ scaleDelta: 0.15 })}
                aria-label="Enlarge selected item"
                className="min-h-[34px] min-w-[34px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => adjustSelectedItem({ rotDelta: 15 })}
                aria-label="Rotate selected item"
                className="min-h-[34px] min-w-[34px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              {selectedTextLayer && (
                <button
                  type="button"
                  onClick={() => {
                    openToolTab('text');
                    setEditingTextId(selectedTextLayer.id);
                    setTextDraft(selectedTextLayer.text);
                    setTextFontId(selectedTextLayer.fontId);
                    setTextColor(selectedTextLayer.color);
                    setTextBgStyle(selectedTextLayer.bgStyle);
                    setTextFontSize(
                      Math.max(
                        14,
                        Math.min(56, Math.round(selectedTextLayer.scale * 24))
                      )
                    );
                  }}
                  className="min-h-[34px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                >
                  Edit
                </button>
              )}
              <button
                type="button"
                onClick={deleteSelectedItem}
                aria-label="Delete selected item"
                className="min-h-[34px] min-w-[34px] rounded-xl bg-red-600/85 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Live Zoom Badge when pinched / zoomed */}
          {Math.abs(zoom - 1) > 0.03 && activeTab !== 'crop' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                pushHistory();
                setZoom(1);
                setPanOffset({ x: 0, y: 0 });
              }}
              className="absolute top-2 left-2 z-30 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white/90 tabular-nums cursor-pointer"
            >
              {zoom.toFixed(1)}x · Reset View
            </button>
          )}

          {/* Inline Toast Feedback */}
          {localToast && (
            <div
              role="status"
              className="absolute top-2.5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-full bg-zinc-900/90 backdrop-blur-md border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xl"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>{localToast}</span>
            </div>
          )}
        </div>

        {/* Floating Frosted Dark-Glass Right-Side Vertical Toolbar */}
        <aside
          aria-label="Editing tools vertical toolbar"
          className="absolute right-2 sm:right-3.5 top-1/2 -translate-y-1/2 z-40 max-h-[calc(100%-16px)] overflow-y-auto no-scrollbar py-1.5 px-1 rounded-2xl bg-zinc-950/60 backdrop-blur-md border border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.55)] flex flex-col items-center gap-1"
        >
          {rightRailTools.map((tool) => {
            const Icon = tool.icon;
            const active = activeTab === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => toggleToolTab(tool.id)}
                aria-label={tool.label}
                aria-pressed={active}
                className={`w-[48px] min-h-[44px] py-1 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'btn-royal-glow text-white'
                    : 'text-white/85 hover:text-white hover:bg-white/12'
                }`}
              >
                <Icon className="w-[17px] h-[17px]" />
                <span className="text-[9.5px] font-bold leading-tight whitespace-nowrap">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </aside>
      </div>

      {/* Mutually Exclusive Caption Bar (Sleek single-line bar when collapsed/tool active; active input only when tapped) */}
      {mode !== 'chat' && (
        <div
          className={`shrink-0 backdrop-blur-md border-t transition-colors ${
            isCaptionExpanded
              ? 'bg-zinc-950/82 border-white/15 px-3 py-2.5 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]'
              : 'bg-zinc-950/65 border-white/10 px-3 py-1.5'
          }`}
        >
          {isCaptionExpanded ? (
            <div className="max-w-4xl w-full mx-auto flex items-center gap-2">
              <div className="flex-1 min-w-0 flex items-center gap-1.5 rounded-2xl bg-white/10 border border-blue-400/75 ring-2 ring-blue-500/25 pl-3.5 pr-1.5 transition-all">
                <input
                  ref={captionInputRef}
                  type="text"
                  value={caption}
                  onFocus={() => {
                    if (activeTab !== null) setActiveTab(null);
                  }}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption, #hashtags, or @mention..."
                  aria-label="Write a caption, #hashtags, or @mention"
                  className="flex-1 min-w-0 min-h-[40px] bg-transparent text-xs sm:text-sm text-white placeholder:text-white/55 focus:outline-none"
                />
                {caption.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCaption('')}
                    aria-label="Clear caption"
                    className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/75 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <EmojiGifPicker
                  darkSurface
                  compactButton
                  placement="top"
                  align="right"
                  usePortal
                  targetInputRef={captionInputRef}
                  onBeforeOpen={openCaptionEditor}
                  onSelectEmoji={(emoji) =>
                    insertTextAtCursor(
                      captionInputRef.current,
                      caption,
                      emoji,
                      setCaption
                    )
                  }
                  buttonClassName="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                />
              </div>
              <button
                type="button"
                onClick={collapseCaptionEditor}
                className="min-h-[38px] px-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
              >
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Done</span>
              </button>
            </div>
          ) : (
            <div className="max-w-4xl w-full mx-auto h-9 flex items-center gap-1.5 rounded-full bg-white/8 hover:bg-white/12 border border-white/14 pl-3.5 pr-1 transition-all">
              <button
                type="button"
                onClick={openCaptionEditor}
                aria-label="Write a caption, #hashtags, or @mention"
                className="flex-1 min-w-0 h-full flex items-center gap-2 text-left cursor-pointer"
              >
                <Hash className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span
                  className={`text-xs truncate ${
                    caption.trim() ? 'text-white font-medium' : 'text-white/60'
                  }`}
                >
                  {caption.trim() || 'Write a caption, #hashtags, or @mention...'}
                </span>
              </button>
              <EmojiGifPicker
                darkSurface
                compactButton
                placement="top"
                align="right"
                usePortal
                targetInputRef={captionInputRef}
                onBeforeOpen={openCaptionEditor}
                onSelectEmoji={(emoji) =>
                  insertTextAtCursor(
                    captionInputRef.current,
                    caption,
                    emoji,
                    setCaption
                  )
                }
                buttonClassName="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              />
            </div>
          )}
        </div>
      )}

      {/* Frosted Dark-Glass Contextual Bottom Tool Panel (Only active when Caption is collapsed) */}
      {activeTab !== null && !isCaptionExpanded && (
        <div className="shrink-0 bg-zinc-950/78 backdrop-blur-md border-t border-white/15 px-3 py-2.5 max-h-[36dvh] overflow-y-auto shadow-[0_-12px_32px_rgba(0,0,0,0.52)]">
          <div className="max-w-4xl w-full mx-auto space-y-2.5">
            {/* Active Panel Header with Done Button */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-400">
                {activeToolMeta?.label ?? activeTab}
              </span>
              <button
                type="button"
                onClick={() => setActiveTab(null)}
                className="min-h-[28px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>

            {/* V1. VIDEO TRIMMER & CUTTER */}
            {activeTab === 'trim' && mediaType === 'video' && (
              <VideoTrimmerTool
                duration={videoDuration}
                currentTime={videoCurrentTime}
                trimStart={trimStart}
                trimEnd={trimEnd > 0 ? trimEnd : videoDuration}
                onChangeTrim={(nextStart, nextEnd, commit) => {
                  if (commit) pushHistory();
                  setTrimStart(nextStart);
                  setTrimEnd(nextEnd);
                }}
                onSeek={(t) => {
                  if (videoElementRef.current) {
                    videoElementRef.current.currentTime = t;
                  }
                  if (blurVideoElementRef.current) {
                    blurVideoElementRef.current.currentTime = t;
                  }
                  setVideoCurrentTime(t);
                }}
                onResetTrim={() => {
                  pushHistory();
                  setTrimStart(0);
                  setTrimEnd(videoDuration);
                  if (videoElementRef.current) {
                    videoElementRef.current.currentTime = 0;
                  }
                }}
              />
            )}

            {/* V2. PLAYBACK SPEED */}
            {activeTab === 'speed' && mediaType === 'video' && (
              <VideoSpeedTool
                playbackRate={playbackRate}
                clipDurationSec={
                  (trimEnd > trimStart ? trimEnd : videoDuration) - trimStart
                }
                onChangeRate={(rate) => {
                  pushHistory();
                  setPlaybackRate(rate);
                }}
              />
            )}

            {/* V3. MUSIC & AUDIO MIXER */}
            {activeTab === 'audio' && mediaType === 'video' && (
              <VideoAudioMixerTool
                musicTrackId={musicTrackId}
                musicTrackTitle={musicTrackTitle}
                originalVolume={originalVolume}
                originalMuted={originalMuted}
                musicVolume={musicVolume}
                onSelectTrack={(trackId, title, customUrl) => {
                  pushHistory();
                  setMusicTrackId(trackId);
                  setMusicTrackTitle(title);
                  if (customUrl !== undefined) {
                    setCustomMusicUrl(customUrl);
                  }
                  if (trackId && !isVideoPaused) {
                    window.setTimeout(() => {
                      bgAudioRef.current?.play().catch(() => {});
                    }, 30);
                  }
                }}
                onChangeOriginalVolume={(vol) => {
                  setOriginalMuted(vol === 0);
                  setOriginalVolume(vol);
                }}
                onToggleOriginalMute={() => {
                  pushHistory();
                  setOriginalMuted((prev) => !prev);
                }}
                onChangeMusicVolume={(vol) => {
                  setMusicVolume(vol);
                }}
              />
            )}

            {/* 1. FILTERS */}
            {activeTab === 'filters' && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {EDITOR_FILTERS.map((preset) => {
                  const active = filterId === preset.id;
                  const thumbFilter = buildCompositeCssFilter(
                    preset.id,
                    DEFAULT_ADJUSTMENTS,
                    false
                  );
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setFilterId(preset.id);
                      }}
                      className={`flex flex-col items-center gap-1 shrink-0 cursor-pointer group ${
                        active ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div
                        className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all bg-zinc-900 ${
                          active
                            ? 'border-blue-500 scale-105 shadow-lg shadow-blue-500/30'
                            : 'border-white/15'
                        }`}
                      >
                        {mediaType === 'image' ? (
                          <img
                            src={mediaSrc}
                            alt={preset.name}
                            style={{ filter: thumbFilter }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <video
                            src={mediaSrc}
                            muted
                            playsInline
                            style={{ filter: thumbFilter }}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-semibold whitespace-nowrap ${
                          active ? 'text-blue-400' : 'text-white/75'
                        }`}
                      >
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 2. ADJUSTMENTS (-100 to +100 Continuous Sliders) */}
            {activeTab === 'adjust' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {adjustmentList.map((adj) => {
                    const val = adjustments[adj.key];
                    const changed = val !== adj.defaultVal;
                    const isActive = activeAdjKey === adj.key;
                    return (
                      <button
                        key={adj.key}
                        type="button"
                        onClick={() => setActiveAdjKey(adj.key)}
                        className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'btn-royal-glow'
                            : 'bg-white/10 hover:bg-white/15 text-white/85 border border-white/10'
                        }`}
                      >
                        <span>{adj.label}</span>
                        {changed && (
                          <span className="text-[11px] tabular-nums opacity-95">
                            {formatSignedValue(val, adj.min, adj.unit)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 px-1">
                  <span className="text-xs font-semibold text-white/80 w-20 shrink-0">
                    {activeAdjustment.label}
                  </span>
                  <div className="relative flex-1 flex items-center">
                    {activeAdjustment.min < 0 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 -translate-x-1/2 w-0.5 h-3.5 bg-white/40 rounded-full"
                      />
                    )}
                    <input
                      type="range"
                      aria-label={activeAdjustment.label}
                      min={activeAdjustment.min}
                      max={activeAdjustment.max}
                      step={1}
                      value={adjustments[activeAdjustment.key]}
                      onPointerDown={() => pushHistory()}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const nextVal = parseInt(e.target.value, 10);
                        setAdjustments((prev) => ({
                          ...prev,
                          [activeAdjustment.key]: nextVal,
                        }));
                      }}
                      className="relative z-10 w-full h-2 accent-blue-500 cursor-pointer"
                    />
                  </div>
                  <span className="w-12 text-right text-xs font-extrabold tabular-nums text-blue-300">
                    {formatSignedValue(
                      adjustments[activeAdjustment.key],
                      activeAdjustment.min,
                      activeAdjustment.unit
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      pushHistory();
                      setAdjustments((prev) => ({
                        ...prev,
                        [activeAdjustment.key]: activeAdjustment.defaultVal,
                      }));
                    }}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}

            {/* 3. CROP, MANUAL FRAME, ROTATE, FLIP & FRAMES */}
            {activeTab === 'crop' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-white/75 flex-wrap">
                  <span>
                    Drag corners/edges to crop ({Math.round(cropRect.w * 100)}% ×{' '}
                    {Math.round(cropRect.h * 100)}%)
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCropCustomized(cropRect) && (
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setCropRect(DEFAULT_CROP_RECT);
                        }}
                        className="min-h-[28px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer shrink-0"
                      >
                        Reset Frame
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setActiveTab(null);
                        showNotice('Crop applied!');
                      }}
                      className="min-h-[28px] px-3 rounded-lg btn-royal-glow text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Apply Crop</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {EDITOR_ASPECT_RATIOS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setAspectId(opt.id);
                        setCropRect(DEFAULT_CROP_RECT);
                      }}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        aspectId === opt.id
                          ? 'btn-royal-glow'
                          : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white/85'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      pushHistory();
                      setRotation((prev) => (prev + 90) % 360);
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                    <span>Rotate 90°</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      pushHistory();
                      setFlipped((prev) => !prev);
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      flipped
                        ? 'btn-royal-glow'
                        : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white/85'
                    }`}
                  >
                    <FlipHorizontal2 className="w-3.5 h-3.5" />
                    <span>Flip</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  <span className="text-[11px] font-semibold text-white/60 shrink-0 pr-1">
                    Frames:
                  </span>
                  {EDITOR_FRAMES.map((fr) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setFrameId(fr.id);
                      }}
                      className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        frameId === fr.id
                          ? 'btn-royal-glow'
                          : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white/85'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: fr.swatchColor }}
                        className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                      />
                      <span>{fr.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 4. TEXT OVERLAYS (With 3D Emoji Picker, Color Swatches & Font Size Slider) */}
            {activeTab === 'text' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0 flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 pl-3 pr-1.5 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/25 transition-all">
                    <input
                      ref={textDraftInputRef}
                      type="text"
                      value={textDraft}
                      onChange={(e) => setTextDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddOrUpdateText();
                        }
                      }}
                      placeholder={
                        editingTextId ? 'Edit text...' : 'Type text to add on canvas...'
                      }
                      className="flex-1 min-w-0 min-h-[38px] bg-transparent text-xs sm:text-sm text-white placeholder:text-white/50 focus:outline-none"
                    />
                    <EmojiGifPicker
                      darkSurface
                      compactButton
                      placement="top"
                      align="right"
                      usePortal
                      targetInputRef={textDraftInputRef}
                      onSelectEmoji={(emoji) =>
                        insertTextAtCursor(
                          textDraftInputRef.current,
                          textDraft,
                          emoji,
                          setTextDraft
                        )
                      }
                      buttonClassName="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!textDraft.trim()}
                    onClick={handleAddOrUpdateText}
                    className="min-h-[38px] px-3.5 rounded-xl btn-royal-glow disabled:opacity-40 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {editingTextId ? 'Update' : 'Add Text'}
                  </button>
                </div>

                {/* Pro Creator Font Size Slider */}
                <div className="flex items-center gap-2.5 px-0.5">
                  <span className="text-[11px] font-bold text-white/75 shrink-0">
                    Size
                  </span>
                  <input
                    type="range"
                    aria-label="Text font size"
                    min={14}
                    max={56}
                    step={1}
                    value={textFontSize}
                    onPointerDown={() => {
                      if (activeTextTargetId) pushHistory();
                    }}
                    onChange={(e) =>
                      handleTextFontSizeChange(parseInt(e.target.value, 10))
                    }
                    className="flex-1 h-1.5 accent-blue-500 cursor-pointer"
                  />
                  <span className="w-10 text-right text-[11px] font-extrabold tabular-nums text-blue-300 shrink-0">
                    {textFontSize}px
                  </span>
                </div>

                {/* Dedicated Color Swatches Row */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                  <span className="text-[11px] font-bold text-white/65 shrink-0">
                    Color
                  </span>
                  <div className="flex items-center gap-1.5">
                    {TEXT_AND_BRUSH_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleTextColorChange(c)}
                        aria-label={`Text color ${c}`}
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer shrink-0 transition-transform ${
                          textColor === c
                            ? 'border-white scale-110 ring-2 ring-blue-400/75'
                            : 'border-white/30 hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Fonts & Background Box Style */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {EDITOR_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleTextFontChange(f.id)}
                      style={{ fontFamily: f.fontFamily }}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        textFontId === f.id
                          ? 'bg-white text-slate-950'
                          : 'bg-white/10 hover:bg-white/15 text-white/85'
                      }`}
                    >
                      {f.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleCycleTextBgStyle}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Box: {textBgStyle}
                  </button>
                </div>
              </div>
            )}

            {/* 5. FREEHAND BRUSH DRAWING */}
            {activeTab === 'draw' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                    {TEXT_AND_BRUSH_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setBrushColor(c)}
                        aria-label={`Brush color ${c}`}
                        style={{ backgroundColor: c }}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer shrink-0 ${
                          brushColor === c ? 'border-white scale-110' : 'border-white/30'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBrushNeon((prev) => !prev)}
                      className={`min-h-[32px] px-2.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap ${
                        brushNeon ? 'btn-royal-glow' : 'bg-white/10 text-white/85'
                      }`}
                    >
                      {brushNeon ? 'Neon Brush' : 'Solid Brush'}
                    </button>
                    <button
                      type="button"
                      disabled={strokes.length === 0}
                      onClick={() => {
                        if (strokes.length === 0) return;
                        pushHistory();
                        setStrokes((prev) => prev.slice(0, -1));
                      }}
                      className="min-h-[32px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Undo Stroke</span>
                    </button>
                    <button
                      type="button"
                      disabled={strokes.length === 0}
                      onClick={() => {
                        pushHistory();
                        setStrokes([]);
                      }}
                      className="min-h-[32px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Clear Draw
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-1">
                  <span className="text-xs font-semibold text-white/75 shrink-0">
                    Brush Size
                  </span>
                  <input
                    type="range"
                    aria-label="Brush size"
                    min={2}
                    max={22}
                    step={1}
                    value={brushSize}
                    onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                    className="flex-1 accent-blue-500 cursor-pointer"
                  />
                  <span className="w-8 text-right text-xs font-bold tabular-nums">
                    {brushSize}
                  </span>
                </div>
              </div>
            )}

            {/* 6. STICKERS (Location, Hashtags, Emoji) */}
            {activeTab === 'stickers' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setStickerCategory('location')}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      stickerCategory === 'location'
                        ? 'btn-royal-glow'
                        : 'bg-white/10 text-white/85'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Location</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerCategory('hashtag')}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      stickerCategory === 'hashtag'
                        ? 'btn-royal-glow'
                        : 'bg-white/10 text-white/85'
                    }`}
                  >
                    <Hash className="w-3.5 h-3.5" />
                    <span>Hashtags</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerCategory('emoji')}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      stickerCategory === 'emoji'
                        ? 'btn-royal-glow'
                        : 'bg-white/10 text-white/85'
                    }`}
                  >
                    <Smile className="w-3.5 h-3.5" />
                    <span>Emoji</span>
                  </button>

                  {stickerCategory !== 'emoji' && (
                    <div className="flex items-center gap-1.5 ml-auto shrink-0">
                      <input
                        type="text"
                        value={customStickerText}
                        onChange={(e) => setCustomStickerText(e.target.value)}
                        placeholder={
                          stickerCategory === 'location'
                            ? 'Custom city...'
                            : '#CustomTag...'
                        }
                        className="w-28 sm:w-36 min-h-[34px] px-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!customStickerText.trim()}
                        onClick={() => {
                          const raw = customStickerText.trim();
                          const val =
                            stickerCategory === 'hashtag' && !raw.startsWith('#')
                              ? `#${raw}`
                              : raw;
                          handleAddSticker(stickerCategory, val);
                          setCustomStickerText('');
                        }}
                        className="min-h-[34px] px-2.5 rounded-xl bg-blue-600 disabled:opacity-40 text-xs font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {stickerCategory === 'location' &&
                    locationOptions.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => handleAddSticker('location', loc)}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-white text-slate-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        <span>{loc}</span>
                      </button>
                    ))}

                  {stickerCategory === 'hashtag' &&
                    HASHTAG_STICKER_PRESETS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleAddSticker('hashtag', tag)}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {tag}
                      </button>
                    ))}

                  {stickerCategory === 'emoji' &&
                    EMOJI_STICKER_COLLECTION.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => handleAddSticker('emoji', em)}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-2xl flex items-center justify-center cursor-pointer shrink-0"
                      >
                        {em}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
