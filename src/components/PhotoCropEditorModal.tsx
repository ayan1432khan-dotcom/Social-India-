import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sun,
  X,
  ZoomIn,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type CropAspect = 'original' | '1:1' | '4:3' | '16:9';
export type StudioFilter = 'normal' | 'bright' | 'bw' | 'warm' | 'vintage';

interface PhotoCropEditorModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  onClose: () => void;
  onApply: (editedDataUrl: string) => void;
}

export function PhotoCropEditorModal({
  isOpen,
  imageSrc,
  onClose,
  onApply,
}: PhotoCropEditorModalProps) {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [aspect, setAspect] = useState<CropAspect>('original');
  const [rotation, setRotation] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [filter, setFilter] = useState<StudioFilter>('normal');
  const [zoom, setZoom] = useState<number>(1);
  const [brightness, setBrightness] = useState<number>(100);
  const [isLoaded, setIsLoaded] = useState(false);

  const aspectOptions: { id: CropAspect; label: string; ratio: number | null }[] = [
    { id: 'original', label: t.photoStudio.aspects.original, ratio: null },
    { id: '1:1', label: t.photoStudio.aspects.square, ratio: 1 },
    { id: '4:3', label: t.photoStudio.aspects.ratio43, ratio: 4 / 3 },
    { id: '16:9', label: t.photoStudio.aspects.ratio169, ratio: 16 / 9 },
  ];

  const filterOptions: { id: StudioFilter; label: string; cssFilter: string }[] = [
    { id: 'normal', label: t.photoStudio.filters.normal, cssFilter: '' },
    { id: 'bright', label: t.photoStudio.filters.bright, cssFilter: 'contrast(1.08) saturate(1.16)' },
    { id: 'bw', label: t.photoStudio.filters.bw, cssFilter: 'grayscale(100%) contrast(1.12)' },
    { id: 'warm', label: t.photoStudio.filters.warm, cssFilter: 'sepia(0.28) saturate(1.25)' },
    { id: 'vintage', label: t.photoStudio.filters.vintage, cssFilter: 'sepia(0.45) contrast(0.95)' },
  ];

  const resetEdits = () => {
    setAspect('original');
    setRotation(0);
    setFlipped(false);
    setFilter('normal');
    setZoom(1);
    setBrightness(100);
  };

  useEffect(() => {
    if (!isOpen || !imageSrc) return;

    resetEdits();
    setIsLoaded(false);

    const img = new Image();
    if (imageSrc.startsWith('http://') || imageSrc.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      loadedImageRef.current = img;
      setIsLoaded(true);
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  useEffect(() => {
    if (!isOpen || !isLoaded || !loadedImageRef.current || !canvasRef.current) return;

    const img = loadedImageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isSwapped = rotation % 180 !== 0;
    const rotatedWidth = isSwapped ? img.naturalHeight : img.naturalWidth;
    const rotatedHeight = isSwapped ? img.naturalWidth : img.naturalHeight;

    const ratioMap: Record<CropAspect, number | null> = {
      original: null,
      '1:1': 1,
      '4:3': 4 / 3,
      '16:9': 16 / 9,
    };
    const targetRatio = ratioMap[aspect];

    let cropWidth = rotatedWidth;
    let cropHeight = rotatedHeight;

    if (targetRatio) {
      const currentRatio = rotatedWidth / rotatedHeight;
      if (currentRatio > targetRatio) {
        cropWidth = Math.round(rotatedHeight * targetRatio);
        cropHeight = rotatedHeight;
      } else {
        cropWidth = rotatedWidth;
        cropHeight = Math.round(rotatedWidth / targetRatio);
      }
    }

    const maxDim = 2160;
    const scale = Math.min(1, maxDim / Math.max(cropWidth, cropHeight));
    const outW = Math.max(1, Math.round(cropWidth * scale));
    const outH = Math.max(1, Math.round(cropHeight * scale));

    canvas.width = outW;
    canvas.height = outH;

    ctx.save();
    ctx.clearRect(0, 0, outW, outH);

    const filterCssMap: Record<StudioFilter, string> = {
      normal: '',
      bright: 'contrast(1.08) saturate(1.16)',
      bw: 'grayscale(100%) contrast(1.12)',
      warm: 'sepia(0.28) saturate(1.25)',
      vintage: 'sepia(0.45) contrast(0.95)',
    };
    const brightnessPart = brightness !== 100 ? `brightness(${brightness}%)` : '';
    const combinedFilter = [brightnessPart, filterCssMap[filter]]
      .filter(Boolean)
      .join(' ')
      .trim();

    if ('filter' in ctx) {
      ctx.filter = combinedFilter || 'none';
    }

    ctx.translate(outW / 2, outH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    if (flipped) {
      ctx.scale(-1, 1);
    }

    const drawW = img.naturalWidth * scale * zoom;
    const drawH = img.naturalHeight * scale * zoom;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [isOpen, isLoaded, aspect, rotation, flipped, filter, zoom, brightness]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || !imageSrc || typeof document === 'undefined') return null;

  const handleSave = () => {
    if (!canvasRef.current) return;
    try {
      const result = canvasRef.current.toDataURL('image/jpeg', 0.96);
      onApply(result);
    } catch {
      onApply(imageSrc);
    }
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.photoStudio.dialogLabel}
      data-no-close-swipe="true"
      style={{ zIndex: 10020 }}
      className="fixed inset-0 z-[10020] bg-[#0A0A0A] text-white flex flex-col justify-between"
    >
      {/* Top Studio Header */}
      <div className="bg-[#161618] border-b border-white/10 px-4 py-3">
        <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>{t.common.cancel}</span>
          </button>

          <h3 className="font-display text-sm sm:text-base font-bold flex items-center gap-1.5 truncate">
            <SlidersHorizontal className="w-4 h-4 text-[#FF9933] shrink-0" />
            <span>{t.photoStudio.title}</span>
          </h3>

          <button
            type="button"
            onClick={handleSave}
            disabled={!isLoaded}
            className="min-h-[40px] px-4 py-1.5 rounded-xl btn-royal-glow bg-[#1877F2] disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            <span>{t.common.done}</span>
          </button>
        </div>
      </div>

      {/* Canvas Preview */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden">
        {!isLoaded ? (
          <p className="text-sm text-white/70">{t.photoStudio.loading}</p>
        ) : (
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[52vh] rounded-lg border-2 border-white/80 shadow-2xl object-contain bg-black"
          />
        )}
      </div>

      {/* Studio Bottom Controls */}
      <div className="bg-[#161618] border-t border-white/10 px-4 py-3.5 sm:py-4">
        <div className="max-w-3xl w-full mx-auto space-y-3">
          {/* Zoom & Brightness Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <ZoomIn className="w-4 h-4 text-[#1877F2] shrink-0" />
              <label htmlFor="studioZoom" className="w-16 shrink-0 font-semibold">
                {t.photoStudio.zoom}
              </label>
              <input
                id="studioZoom"
                type="range"
                min={1}
                max={2.5}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-[#1877F2] cursor-pointer"
              />
              <span className="w-10 text-right tabular-nums text-white/85">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <Sun className="w-4 h-4 text-[#FF9933] shrink-0" />
              <label htmlFor="studioBrightness" className="w-16 shrink-0 font-semibold">
                {t.photoStudio.brightness}
              </label>
              <input
                id="studioBrightness"
                type="range"
                min={60}
                max={150}
                step={5}
                value={brightness}
                onChange={(e) => setBrightness(parseInt(e.target.value, 10))}
                className="flex-1 accent-[#FF9933] cursor-pointer"
              />
              <span className="w-10 text-right tabular-nums text-white/85">
                {brightness}%
              </span>
            </div>
          </div>

          {/* Aspect Ratio & Transform Row */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {aspectOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAspect(opt.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  aspect === opt.id
                    ? 'btn-royal-glow'
                    : 'bg-[#2C2C2E] hover:bg-[#3A3A3C] text-white/90 border border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setRotation((prev) => (prev + 90) % 360)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] border border-white/10 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5 text-[#FF9933]" />
              <span>{t.photoStudio.rotate90}</span>
            </button>

            <button
              type="button"
              onClick={() => setFlipped((prev) => !prev)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                flipped
                  ? 'btn-royal-glow'
                  : 'bg-[#2C2C2E] hover:bg-[#3A3A3C] border border-white/10 text-white/90'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              <span>{t.photoStudio.flip}</span>
            </button>

            <button
              type="button"
              onClick={resetEdits}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] border border-white/10 text-white/85 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.photoStudio.reset}</span>
            </button>
          </div>

          {/* Filter Row */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {filterOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === opt.id
                    ? 'bg-[#138808] text-white'
                    : 'bg-[#2C2C2E] hover:bg-[#3A3A3C] border border-white/10 text-white/85'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
