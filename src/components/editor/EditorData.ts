export type EditorFilterId =
  | 'original'
  | 'vivid'
  | 'warm'
  | 'cool'
  | 'vintage'
  | 'cinematic'
  | 'bw'
  | 'hd_enhance';

export type EditorAspectRatioId = 'free' | '1:1' | '4:5' | '9:16' | '16:9';

export type EditorFrameId =
  | 'none'
  | 'classic_white'
  | 'polaroid'
  | 'film_strip'
  | 'royal_gold'
  | 'neon_blue'
  | 'tricolor';

export type EditorFontId =
  | 'modern'
  | 'editorial'
  | 'poster'
  | 'script'
  | 'mono'
  | 'neon';

export type EditorToolTab =
  | 'trim'
  | 'speed'
  | 'audio'
  | 'filters'
  | 'adjust'
  | 'crop'
  | 'text'
  | 'draw'
  | 'stickers';

export interface VideoSpeedPreset {
  rate: number;
  label: string;
  tag: string;
}

export const VIDEO_SPEED_PRESETS: VideoSpeedPreset[] = [
  { rate: 0.5, label: '0.5x', tag: 'Slow-Mo' },
  { rate: 1, label: '1x', tag: 'Normal' },
  { rate: 1.5, label: '1.5x', tag: 'Fast' },
  { rate: 2, label: '2x', tag: 'Turbo' },
];

export interface MusicTrackPreset {
  id: string;
  title: string;
  artist: string;
  vibe: string;
  bpm: number;
  durationSec: number;
  accentColor: string;
}

export const TRENDING_MUSIC_TRACKS: MusicTrackPreset[] = [
  {
    id: 'cinematic_beat',
    title: 'Cinematic Beat',
    artist: 'Studio Score',
    vibe: 'Epic & Deep',
    bpm: 92,
    durationSec: 12,
    accentColor: '#3B82F6',
  },
  {
    id: 'lofi_chill',
    title: 'Lo-Fi Chill',
    artist: 'Midnight Chai',
    vibe: 'Warm & Relaxed',
    bpm: 78,
    durationSec: 12,
    accentColor: '#8B5CF6',
  },
  {
    id: 'desi_vibe',
    title: 'Desi Vibe',
    artist: 'Patna Grooves',
    vibe: 'Festive & Folk',
    bpm: 108,
    durationSec: 10,
    accentColor: '#FF9933',
  },
  {
    id: 'upbeat_pop',
    title: 'Upbeat Pop',
    artist: 'Neon Pulse',
    vibe: 'Reels Energy',
    bpm: 122,
    durationSec: 10,
    accentColor: '#EC4899',
  },
  {
    id: 'acoustic',
    title: 'Acoustic Breeze',
    artist: 'Strings & Soul',
    vibe: 'Soft Guitar',
    bpm: 96,
    durationSec: 12,
    accentColor: '#10B981',
  },
];

export interface EditorAdjustments {
  brightness: number; // -100 to +100 (0 default)
  contrast: number; // -100 to +100 (0 default)
  saturation: number; // -100 to +100 (0 default)
  warmth: number; // -100 to +100 (0 default)
  vignette: number; // 0 to 100 (0 default)
}

export const DEFAULT_ADJUSTMENTS: EditorAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  vignette: 0,
};

export interface EditorCropRect {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0.15..1
  h: number; // 0.15..1
}

export const DEFAULT_CROP_RECT: EditorCropRect = {
  x: 0,
  y: 0,
  w: 1,
  h: 1,
};

export interface EditorFilterPreset {
  id: EditorFilterId;
  name: string;
  cssFilter: string;
  vignetteBoost?: number;
}

export const EDITOR_FILTERS: EditorFilterPreset[] = [
  {
    id: 'original',
    name: 'Original',
    cssFilter: '',
  },
  {
    id: 'vivid',
    name: 'Vivid',
    cssFilter: 'contrast(1.16) saturate(1.42) brightness(1.04)',
  },
  {
    id: 'warm',
    name: 'Warm',
    cssFilter: 'sepia(0.28) saturate(1.3) brightness(1.04) contrast(1.05)',
  },
  {
    id: 'cool',
    name: 'Cool',
    cssFilter: 'hue-rotate(-14deg) saturate(1.14) contrast(1.07) brightness(1.02)',
  },
  {
    id: 'vintage',
    name: 'Vintage',
    cssFilter: 'sepia(0.46) contrast(0.92) brightness(1.05) saturate(0.84)',
    vignetteBoost: 22,
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    cssFilter: 'contrast(1.24) saturate(0.88) brightness(0.96) sepia(0.14)',
    vignetteBoost: 28,
  },
  {
    id: 'bw',
    name: 'B&W',
    cssFilter: 'grayscale(100%) contrast(1.2) brightness(1.03)',
  },
  {
    id: 'hd_enhance',
    name: 'HD Enhance',
    cssFilter: 'contrast(1.18) saturate(1.24) brightness(1.05)',
  },
];

export interface EditorAspectOption {
  id: EditorAspectRatioId;
  label: string;
  shortLabel: string;
  ratio: number | null;
}

export const EDITOR_ASPECT_RATIOS: EditorAspectOption[] = [
  { id: 'free', label: 'Free', shortLabel: 'Free', ratio: null },
  { id: '1:1', label: '1:1 Post', shortLabel: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5 Portrait', shortLabel: '4:5', ratio: 4 / 5 },
  { id: '9:16', label: '9:16 Story/Reel', shortLabel: '9:16', ratio: 9 / 16 },
  { id: '16:9', label: '16:9 Wide', shortLabel: '16:9', ratio: 16 / 9 },
];

export interface EditorFontOption {
  id: EditorFontId;
  name: string;
  fontFamily: string;
  fontWeight: number;
  italic?: boolean;
  neon?: boolean;
}

export const EDITOR_FONTS: EditorFontOption[] = [
  {
    id: 'modern',
    name: 'Modern',
    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    fontWeight: 800,
  },
  {
    id: 'editorial',
    name: 'Classic',
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontWeight: 700,
    italic: true,
  },
  {
    id: 'poster',
    name: 'Bold',
    fontFamily: 'Impact, "Arial Black", sans-serif',
    fontWeight: 800,
  },
  {
    id: 'script',
    name: 'Script',
    fontFamily: '"Brush Script MT", "Segoe Script", cursive',
    fontWeight: 600,
  },
  {
    id: 'mono',
    name: 'Typewriter',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontWeight: 700,
  },
  {
    id: 'neon',
    name: 'Neon',
    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    fontWeight: 800,
    neon: true,
  },
];

export interface EditorFrameOption {
  id: EditorFrameId;
  name: string;
  swatchColor: string;
}

export const EDITOR_FRAMES: EditorFrameOption[] = [
  { id: 'none', name: 'None', swatchColor: '#2C2C32' },
  { id: 'classic_white', name: 'White Border', swatchColor: '#FFFFFF' },
  { id: 'polaroid', name: 'Polaroid', swatchColor: '#F8FAFC' },
  { id: 'film_strip', name: 'Film Strip', swatchColor: '#111827' },
  { id: 'royal_gold', name: 'Royal Gold', swatchColor: '#F59E0B' },
  { id: 'neon_blue', name: 'Neon Blue', swatchColor: '#3B82F6' },
  { id: 'tricolor', name: 'Tricolor India', swatchColor: '#FF9933' },
];

export const TEXT_AND_BRUSH_COLORS: string[] = [
  '#FFFFFF',
  '#0F172A',
  '#3B82F6',
  '#FF9933',
  '#10B981',
  '#EF4444',
  '#EC4899',
  '#FACC15',
  '#06B6D4',
  '#A855F7',
];

export const LOCATION_STICKER_PRESETS: string[] = [
  'New Delhi, India',
  'Mumbai, MH',
  'Patna, Bihar',
  'Bengaluru, KA',
  'Jaipur, RJ',
  'Varanasi, UP',
  'Kolkata, WB',
  'Hyderabad, TS',
];

export const HASHTAG_STICKER_PRESETS: string[] = [
  '#SocialIndia',
  '#DesiVibes',
  '#Trending',
  '#Photography',
  '#ReelsIndia',
  '#GoodVibes',
  '#IncredibleIndia',
  '#WeekendMood',
];

export const EMOJI_STICKER_COLLECTION: string[] = [
  '🔥',
  '❤️',
  '🇮🇳',
  '✨',
  '🎉',
  '😍',
  '🙌',
  '📸',
  '🎵',
  '💯',
  '🌟',
  '🥳',
  '☕',
  '🚀',
  '🦋',
  '👑',
  '🙏',
  '🫶',
  '💫',
  '🎬',
];

export interface EditorTextLayer {
  id: string;
  text: string;
  xPct: number;
  yPct: number;
  fontId: EditorFontId;
  color: string;
  bgStyle: 'none' | 'solid' | 'glass';
  scale: number;
  rotation: number;
}

export interface EditorStickerLayer {
  id: string;
  kind: 'emoji' | 'location' | 'hashtag';
  content: string;
  xPct: number;
  yPct: number;
  scale: number;
  rotation: number;
}

export interface EditorDrawStroke {
  id: string;
  color: string;
  width: number;
  neon: boolean;
  points: { x: number; y: number }[];
}

export function buildCompositeCssFilter(
  filterId: EditorFilterId,
  adjustments: EditorAdjustments,
  magicHdEnhance: boolean
): string {
  const parts: string[] = [];

  if (adjustments.brightness !== 0) {
    const val = Math.max(0.25, 1 + adjustments.brightness * 0.0065);
    parts.push(`brightness(${val.toFixed(2)})`);
  }
  if (adjustments.contrast !== 0) {
    const val = Math.max(0.25, 1 + adjustments.contrast * 0.0065);
    parts.push(`contrast(${val.toFixed(2)})`);
  }
  if (adjustments.saturation !== 0) {
    const val = Math.max(0, 1 + adjustments.saturation * 0.01);
    parts.push(`saturate(${val.toFixed(2)})`);
  }
  if (adjustments.warmth > 0) {
    const sepiaAmt = (adjustments.warmth / 100) * 0.52;
    const satBoost = 1 + (adjustments.warmth / 100) * 0.25;
    parts.push(`sepia(${sepiaAmt.toFixed(2)}) saturate(${satBoost.toFixed(2)})`);
  } else if (adjustments.warmth < 0) {
    const coolDeg = (adjustments.warmth / 100) * 28;
    parts.push(`hue-rotate(${coolDeg.toFixed(1)}deg)`);
  }

  const preset = EDITOR_FILTERS.find((f) => f.id === filterId);
  if (preset?.cssFilter) {
    parts.push(preset.cssFilter);
  }

  if (magicHdEnhance && filterId !== 'hd_enhance') {
    parts.push('contrast(1.12) saturate(1.18) brightness(1.04)');
  }

  return parts.join(' ').trim() || 'none';
}

export function getEffectiveVignette(
  filterId: EditorFilterId,
  adjustments: EditorAdjustments
): number {
  const preset = EDITOR_FILTERS.find((f) => f.id === filterId);
  return Math.min(90, adjustments.vignette + (preset?.vignetteBoost ?? 0));
}

export function getAspectRatioNumber(aspectId: EditorAspectRatioId): number | null {
  const found = EDITOR_ASPECT_RATIOS.find((item) => item.id === aspectId);
  return found?.ratio ?? null;
}
