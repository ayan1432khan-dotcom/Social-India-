export type AspectPresetId = 'original' | 'free' | '1:1' | '4:5' | '9:16' | '16:9';
export type ToolId =
  | 'canvas'
  | 'audio'
  | 'sticker'
  | 'text'
  | 'effect'
  | 'filter'
  | 'pip'
  | 'frames'
  | 'photos'
  | 'blur'
  | 'split'
  | 'background'
  | 'animation'
  | 'volume'
  | 'cut'
  | 'crop'
  | null;
export type EffectCategoryId = 'all' | 'slide' | 'fade' | 'zoom' | 'glitch' | 'light';
export type EffectId =
  | 'none'
  // Slide & Move (15)
  | 'slide_left'
  | 'slide_right'
  | 'slide_up'
  | 'slide_down'
  | 'push_left'
  | 'push_right'
  | 'push_up'
  | 'push_down'
  | 'diag_top_left'
  | 'diag_bottom_right'
  | 'whip_pan_left'
  | 'whip_pan_right'
  | 'curtain_open'
  | 'curtain_close'
  | 'elastic_bounce'
  // Fade & Dissolve (12)
  | 'smooth_fade_out'
  | 'cross_dissolve'
  | 'soft_blur_vanish'
  | 'dreamy_mist'
  | 'dip_black'
  | 'dip_white'
  | 'flash_white'
  | 'vignette'
  | 'ghost_trail'
  | 'ripple_dissolve'
  | 'pixel_dissolve'
  | 'iris_circle_close'
  // Zoom & Spin (15)
  | 'zoom'
  | 'ken_burns_in'
  | 'slow_zoom_out'
  | 'crash_zoom'
  | 'spin_cw'
  | 'spin_ccw'
  | 'tilt_left'
  | 'tilt_right'
  | 'camera_shake'
  | 'earthquake'
  | 'heartbeat_pulse'
  | 'swing_pendulum'
  | 'flip_horizontal'
  | 'flip_vertical'
  | 'card_flip_3d'
  // Glitch & Retro (10)
  | 'glitch'
  | 'rgb_split'
  | 'vhs'
  | 'old_film_grain'
  | 'cinema_letterbox'
  | 'neon_edge_glow'
  | 'chromatic_blur'
  | 'tv_static'
  | 'mirror_split'
  | 'kaleidoscope'
  // Light & Sparkle (10)
  | 'sparkle'
  | 'floating_bokeh'
  | 'sun_flare'
  | 'prism_rainbow'
  | 'raindrops'
  | 'snowfall'
  | 'fire_embers'
  | 'soft_glow'
  | 'spotlight'
  | 'strobe_flash';
export type TransitionId = 'cut' | 'dissolve' | 'slide' | 'flash';
export type FilterId = 'original' | 'warm' | 'vintage' | 'cinematic' | 'bw';
export type FontStyleId = 'modern' | 'classic' | 'mono' | 'poster' | 'handwritten' | 'bold';
export type TextBgStyleId = 'none' | 'dark' | 'light' | 'accent' | 'label' | 'outline' | 'shadow';
export type TextAlignId = 'left' | 'center' | 'right';
export type TextAnimationId = 'none' | 'typewriter' | 'fade' | 'bounce' | 'glow';
export type AnimationCategory = 'in' | 'out' | 'combo';
export type ClipAnimationId = 'none' | 'fadeIn' | 'zoomIn' | 'slideLeft' | 'bounce' | 'spin';

export type StickerCategoryId =
  | 'all'
  | 'laughing'
  | 'sad'
  | 'meme'
  | 'trending'
  | 'love'
  | 'desi'
  | 'funny'
  | 'badges'
  | 'arrows'
  | 'nature';

export type StickerEffect3dId = 'gloss' | 'pop' | 'neon' | 'gold' | 'holo' | 'retro';

export interface CropRect {
  x: number; // normalized 0..1 left inset
  y: number; // normalized 0..1 top inset
  width: number; // normalized 0.2..1
  height: number; // normalized 0.2..1
  zoom: number; // 1.0..3.0
  fineAngle: number; // -45..45
  lockedAspect: 'free' | '1:1' | '4:5' | '9:16' | '16:9';
}

export interface MediaClip {
  id: string;
  type: 'photo' | 'video';
  title: string;
  src: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  maxDuration: number;
  volume?: number; // 0 to 2 (0% to 200%)
  muted?: boolean;
  rotation?: number; // 0, 90, 180, 270
  flipH?: boolean;
  flipV?: boolean;
  crop?: CropRect;
  effectId?: EffectId;
  blobKey?: string;
}

export type MusicStoreCategoryId =
  | 'trending'
  | 'latest'
  | 'hindi'
  | 'bhojpuri'
  | 'qawwali'
  | 'naat'
  | 'punjabi'
  | 'english'
  | 'dialogue';

export interface MusicStoreCategory {
  id: MusicStoreCategoryId;
  title: string;
  subtitle: string;
  searchTerm: string;
  accent: string;
  gradientCss: string;
}

export type AudioStoreMode = 'shorts' | 'full';

export interface AudioTrack {
  id: string;
  categoryId?: MusicStoreCategoryId;
  title: string;
  artist: string;
  tag?: string;
  language?: string;
  mood?: string;
  industry?: string;
  actors?: string[];
  singers?: string[];
  genre?: string;
  moods?: string[];
  duration: number;
  bpm: number;
  accent?: string;
  artworkUrl100?: string | null;
  previewUrl?: string | null;
  audioUrl?: string | null;
  isShort?: boolean;
  mode?: AudioStoreMode;
  isCustom?: boolean;
  objectUrl?: string;
  blobKey?: string;
}

export type LayerKind = 'music' | 'text' | 'sticker' | 'pip' | 'effect' | 'frame' | 'blur';

export type FrameCategoryId = 'all' | 'smoke' | 'lightning' | 'flowers' | 'lights' | 'neon' | 'festival';
export type FrameStyleType = 'smoke' | 'lightning' | 'flowers' | 'lights' | 'neon' | 'festival';

export interface AnimatedFramePreset {
  id: string;
  name: string;
  category: Exclude<FrameCategoryId, 'all'>;
  styleType: FrameStyleType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  emojis: string[];
  borderStyle: 'double' | 'glow' | 'dashed' | 'gradient' | 'marquee' | 'ornate';
  speed: 'slow' | 'medium' | 'fast';
  thickness: number;
}

export interface EffectSegment {
  id: string;
  effectId?: EffectId;
  animationId?: ClipAnimationId;
  animationDuration?: number;
  label: string;
  glyph: string;
  accent: string;
  startTime: number;
  endTime: number;
  zIndex?: number;
}

export interface FrameSegment {
  id: string;
  frame: AnimatedFramePreset;
  startTime: number;
  endTime: number;
  zIndex?: number;
}

export interface StickerOverlay {
  id: string;
  emoji?: string;
  imageUri?: string;
  label?: string;
  effect3d?: StickerEffect3dId;
  x: number;
  y: number;
  scale: number;
  rotation?: number;
  zIndex?: number;
  startTime?: number;
  endTime?: number;
  blobKey?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  color: string;
  bgColor?: string;
  borderColor?: string;
  bgStyle: TextBgStyleId;
  fontStyle: FontStyleId;
  align?: TextAlignId;
  textAnim?: TextAnimationId;
  boxWidth?: number;
  x: number;
  y: number;
  scale: number;
  rotation?: number;
  zIndex?: number;
  startTime?: number;
  endTime?: number;
}

export type PipBlendMode = 'normal' | 'soft-light' | 'screen';

export interface PipOverlay {
  id: string;
  src: string;
  type: 'photo' | 'video';
  x: number;
  y: number;
  scale: number;
  rotation?: number;
  zIndex?: number;
  rounded: boolean;
  opacity?: number; // 0..1 (default 1)
  blendMode?: PipBlendMode; // 'normal' | 'soft-light' | 'screen'
  startTime?: number;
  endTime?: number;
  blobKey?: string;
}

export type BlurShape = 'square' | 'round';

export interface BlurSegment {
  id: string;
  shape: BlurShape;
  intensity: number; // 0..100
  x: number;
  y: number;
  boxWidth?: number; // base width on 305px stage (default 96)
  scale: number;
  rotation?: number;
  zIndex?: number;
  startTime: number;
  endTime: number;
}

export interface AudioSegment {
  id: string;
  track: AudioTrack;
  startTime: number;
  endTime: number;
  sourceStart: number;
  zIndex?: number;
}

export interface UnifiedTimelineLayer {
  id: string;
  type: LayerKind;
  startTime: number;
  endTime: number;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
  sourceStart?: number;
}

export function createLayerId(type: LayerKind | 'clip' | 'audio' = 'music'): string {
  const prefix = type === 'audio' ? 'music' : type;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface EditorState {
  clips: MediaClip[];
  aspectId: AspectPresetId;
  canvasBg: string;
  canvasGradient: string | null;
  canvasBlur: boolean;
  filterId: FilterId;
  brightness: number;
  contrast: number;
  effectId: EffectId;
  effectSegments?: EffectSegment[];
  frameSegments?: FrameSegment[];
  blurSegments?: BlurSegment[];
  transitionId: TransitionId;
  animationCategory: AnimationCategory;
  animationId: ClipAnimationId;
  animationDuration: number;
  stickers: StickerOverlay[];
  texts: TextOverlay[];
  pip: PipOverlay | null;
  pips?: PipOverlay[];
  layers?: UnifiedTimelineLayer[];
  audioTrack: AudioTrack | null;
  audioSegments?: AudioSegment[];
  audioTrimStart: number;
  audioTrimEnd: number;
  originalVolume: number; // 0 to 2 (0% to 200%)
  originalMuted: boolean;
  musicVolume: number;
  recentColors: string[];
}

export interface SavedStudioProject {
  id: string;
  title: string;
  thumbnail: string;
  createdAt: number;
  updatedAt: number;
  duration: number;
  mediaType: 'video' | 'photo';
  aspectId: AspectPresetId;
  clipCount: number;
  trackTitle: string;
  skipEditMode: boolean;
  fileName?: string;
  editorState: EditorState;
}

export const DEFAULT_CROP: CropRect = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
  zoom: 1,
  fineAngle: 0,
  lockedAspect: 'free',
};

export const SAMPLE_IMAGES = {
  lake: '/src/assets/images/emerald_lake_kayaks_1796955110066.jpg',
  domes: '/src/assets/images/geodesic_night_domes_1796955110578.jpg',
  jaipur: '/src/assets/images/jaipur_rooftop_pip_1796955111138.jpg',
};

export const INITIAL_CLIPS: MediaClip[] = [
  {
    id: 'clip-1',
    type: 'photo',
    title: 'Emerald Lake',
    src: SAMPLE_IMAGES.lake,
    duration: 5.5,
    trimStart: 0,
    trimEnd: 5.5,
    maxDuration: 600.0,
    volume: 1.0,
    muted: false,
    rotation: 0,
    flipH: false,
    flipV: false,
    crop: { ...DEFAULT_CROP },
  },
  {
    id: 'clip-2',
    type: 'photo',
    title: 'Night Domes',
    src: SAMPLE_IMAGES.domes,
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
  },
];

export const ASPECT_PRESETS: { id: AspectPresetId; label: string; ratio: number }[] = [
  { id: 'original', label: 'Original', ratio: 9 / 16 },
  { id: 'free', label: 'Free', ratio: 3 / 4 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
];

export const CANVAS_BACKGROUNDS = [
  { id: 'obsidian', label: 'Obsidian', color: '#09090B' },
  { id: 'slate', label: 'Slate', color: '#1E293B' },
  { id: 'ivory', label: 'Ivory', color: '#F5F0E6' },
  { id: 'saffron', label: 'Terracotta', color: '#7C2D12' },
  { id: 'indigo', label: 'Midnight', color: '#1E1B4B' },
  { id: 'lagoon', label: 'Lagoon', color: '#134E4A' },
];

export const CANVAS_GRADIENTS = [
  { id: 'sunset', label: 'Sunset', top: '#9A3412', bottom: '#09090B', css: 'linear-gradient(160deg, #9A3412 0%, #4C1D95 55%, #09090B 100%)' },
  { id: 'ocean', label: 'Ocean', top: '#0D9488', bottom: '#09090B', css: 'linear-gradient(160deg, #0D9488 0%, #1E3A8A 65%, #09090B 100%)' },
  { id: 'berry', label: 'Crimson', top: '#BE123C', bottom: '#09090B', css: 'linear-gradient(160deg, #BE123C 0%, #4C0519 60%, #09090B 100%)' },
  { id: 'emerald', label: 'Forest', top: '#059669', bottom: '#09090B', css: 'linear-gradient(160deg, #059669 0%, #064E3B 55%, #09090B 100%)' },
  { id: 'dusk', label: 'Dusk', top: '#4338CA', bottom: '#09090B', css: 'linear-gradient(160deg, #4338CA 0%, #1E1B4B 60%, #09090B 100%)' },
];

export const CLIP_ANIMATIONS: { id: ClipAnimationId; label: string; category: AnimationCategory | 'all' }[] = [
  { id: 'none', label: 'None', category: 'all' },
  { id: 'fadeIn', label: 'Fade In', category: 'in' },
  { id: 'zoomIn', label: 'Zoom In', category: 'in' },
  { id: 'slideLeft', label: 'Slide Left', category: 'in' },
  { id: 'bounce', label: 'Bounce', category: 'combo' },
  { id: 'spin', label: 'Spin', category: 'out' },
];

export const MUSIC_STORE_CATEGORIES: MusicStoreCategory[] = [
  {
    id: 'trending',
    title: 'Trending',
    subtitle: 'Viral Reels, Top Hits & Most Used Tracks',
    searchTerm: 'trending bollywood viral hindi hits',
    accent: '#EC4899',
    gradientCss: 'linear-gradient(145deg, rgba(236,72,153,0.32) 0%, rgba(30,16,32,0.94) 75%)',
  },
  {
    id: 'latest',
    title: 'Latest',
    subtitle: 'Brand New Releases & Fresh Studio Uploads',
    searchTerm: 'latest hindi bollywood new songs 2025',
    accent: '#8B5CF6',
    gradientCss: 'linear-gradient(145deg, rgba(139,92,246,0.32) 0%, rgba(22,16,38,0.94) 75%)',
  },
  {
    id: 'hindi',
    title: 'Hindi Gana',
    subtitle: 'Bollywood, Romantic, Sad & Reel Hits',
    searchTerm: 'hindi bollywood songs',
    accent: '#FF3B5C',
    gradientCss: 'linear-gradient(145deg, rgba(255,59,92,0.28) 0%, rgba(32,16,28,0.92) 75%)',
  },
  {
    id: 'bhojpuri',
    title: 'Bhojpuri',
    subtitle: 'Desi Tadka, Folk & DJ Beats',
    searchTerm: 'bhojpuri songs pawan singh',
    accent: '#F97316',
    gradientCss: 'linear-gradient(145deg, rgba(249,115,22,0.28) 0%, rgba(34,20,14,0.92) 75%)',
  },
  {
    id: 'qawwali',
    title: 'Urdu / Qawwali',
    subtitle: 'Sufi Qawwali, Classic & Mehfil Tracks',
    searchTerm: 'qawwali nusrat fateh ali khan',
    accent: '#F59E0B',
    gradientCss: 'linear-gradient(145deg, rgba(245,158,11,0.26) 0%, rgba(34,24,14,0.92) 75%)',
  },
  {
    id: 'naat',
    title: 'Naat',
    subtitle: 'Soulful Naat-e-Pak, Hamd & Islamic Vocals',
    searchTerm: 'naat owais raza qadri',
    accent: '#10B981',
    gradientCss: 'linear-gradient(145deg, rgba(16,185,129,0.26) 0%, rgba(15,29,26,0.92) 75%)',
  },
  {
    id: 'punjabi',
    title: 'Punjabi',
    subtitle: 'Bhangra Bass, Hip-Hop & Vibe',
    searchTerm: 'punjabi songs diljit dosanjh',
    accent: '#06B6D4',
    gradientCss: 'linear-gradient(145deg, rgba(6,182,212,0.26) 0%, rgba(14,24,36,0.92) 75%)',
  },
  {
    id: 'english',
    title: 'English',
    subtitle: 'Pop, Lo-Fi Chill & Travel Beats',
    searchTerm: 'english pop hits',
    accent: '#3B82F6',
    gradientCss: 'linear-gradient(145deg, rgba(59,130,246,0.26) 0%, rgba(16,22,38,0.92) 75%)',
  },
  {
    id: 'dialogue',
    title: 'Dialogue',
    subtitle: 'Viral Movie Dialogues, Shayari & Attitude',
    searchTerm: 'hindi movie dialogue shayari',
    accent: '#A855F7',
    gradientCss: 'linear-gradient(145deg, rgba(168,85,247,0.28) 0%, rgba(22,18,38,0.92) 75%)',
  },
];

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function formatDurationMMSS(sec: number): string {
  const totalSec = Math.max(0, Math.round(sec || 0));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

const SHORT_CLIP_DURATIONS = [15, 22, 30, 34, 45, 60];

export function getShortClipDuration(seed: string | number, currentDuration?: number): number {
  const rounded = Math.round(Number(currentDuration));
  if (Number.isFinite(rounded) && rounded >= 15 && rounded <= 60) {
    return rounded;
  }
  const str = String(seed || 'short');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return SHORT_CLIP_DURATIONS[hash % SHORT_CLIP_DURATIONS.length];
}

export const SHORTS_SUB_QUERIES = [
  'bollywood',
  'hindi',
  'viral',
  'romantic',
  'sad',
  'remix',
  'lofi',
  'hits',
  'trending',
  'unplugged',
  'mashup',
  'classic',
  'punjabi',
  'sufi',
];

const CATEGORY_INFINITE_QUERIES: Record<MusicStoreCategoryId, string[]> = {
  trending: [
    'trending bollywood viral reels',
    'arijit singh viral hits',
    'punjabi trending diljit dosanjh',
    'hindi romantic trending songs',
    'bhojpuri viral dj hits',
    'sufi qawwali trending reels',
    'top bollywood party songs',
    'viral indian reels music',
  ],
  latest: [
    'latest bollywood songs 2025',
    'new hindi songs arijit singh',
    'fresh punjabi releases 2025',
    'new bhojpuri song pawan singh',
    'latest hindi romantic tracks',
    'new naat sharif studio',
    'latest sufi qawwali release',
    'new indian pop hits',
  ],
  hindi: [
    'hindi bollywood hits',
    'arijit singh hindi songs',
    'mohammed rafi old classic',
    'kishore kumar retro hindi',
    'lata mangeshkar classic',
    'hindi sad romantic songs',
  ],
  bhojpuri: [
    'bhojpuri songs pawan singh',
    'khesari lal yadav bhojpuri',
    'bhojpuri dj hits',
    'shilpi raj bhojpuri',
  ],
  qawwali: [
    'nusrat fateh ali khan qawwali',
    'rahat fateh ali khan sufi',
    'sabri brothers qawwali',
    'urdu sufi mehfil qawwali',
  ],
  naat: [
    'owais raza qadri naat',
    'junaid jamshed naat hamd',
    'naat e pak islamic vocals',
    'hafiz tahir qadri naat',
  ],
  punjabi: [
    'diljit dosanjh punjabi',
    'karan aujla punjabi hits',
    'sidhu moose wala punjabi',
    'bhangra punjabi party',
  ],
  english: [
    'english pop hits',
    'lofi chill english',
    'travel vlog indie pop',
    'acoustic english hits',
  ],
  dialogue: [
    'hindi movie dialogue',
    'urdu shayari attitude',
    'bollywood iconic dialogue',
    'motivational hindi shayari',
  ],
};

const INDIAN_TERM_HINTS = [
  'hindi', 'bollywood', 'gana', 'gaana', 'bhojpuri', 'punjabi', 'tollywood', 'south', 'telugu', 'tamil',
  'urdu', 'qawwali', 'sufi', 'naat', 'hamd', 'islamic', 'devotional', 'dialogue', 'shayari', 'ghazal',
  'rafi', 'mohammed rafi', 'kishore', 'lata', 'mangeshkar', 'arijit', 'kumar sanu', 'udit', 'narayan',
  'alka', 'yagnik', 'shreya', 'ghoshal', 'sonu', 'nigam', 'jubin', 'atif', 'neha', 'asha', 'mukesh',
  'nusrat', 'rahat', 'jagjit', 'ghulam ali', 'owais', 'qadri', 'junaid', 'jamshed',
  'shah rukh', 'srk', 'salman', 'aamir', 'ranbir', 'akshay', 'ajay', 'devgn',
  'pawan', 'khesari', 'nirahua', 'diljit', 'sidhu', 'karan aujla', 'ap dhillon',
  'mehfil', 'bhajan', 'desi', 'bhangra', '90s', 'old gold', 'heartbreak',
  'kesariya', 'tum hi ho', 'lag jaa gale', 'rashke qamar', 'tajdar', 'mustafa', 'barish',
  'pyar', 'ishq', 'dil', 'sanam', 'mohabbat', 'bewafa', 'zindagi', 'yaad',
];

const MOOD_ERA_SYNONYMS: Record<string, string[]> = {
  old: ['old', 'old gold', 'classic', 'retro', 'vintage', '70s', '80s', '90s', 'rafi', 'kishore', 'lata', 'jagjit'],
  gold: ['old gold', 'old', 'classic', 'retro', '90s classic', 'rafi', 'kishore', 'lata'],
  '90s': ['90s', '90s classic', 'kumar sanu', 'udit narayan', 'alka yagnik', 'shah rukh khan', 'salman khan', 'aamir khan'],
  retro: ['retro', 'old', 'old gold', 'classic', 'vintage', 'rafi', 'kishore', 'lata'],
  classic: ['classic', '90s classic', 'old gold', 'old', 'retro', 'mehfil', 'rafi', 'kishore', 'lata', 'nusrat', 'ghazal'],
  rafi: ['rafi', 'mohammed rafi', 'old gold', 'classic'],
  kishore: ['kishore', 'kishore kumar', 'old gold', 'classic'],
  lata: ['lata', 'lata mangeshkar', 'old gold', 'classic'],
  arijit: ['arijit', 'arijit singh', 'bollywood', 'romantic', 'sad', 'heartbreak', 'ranbir kapoor'],
  sanu: ['kumar sanu', '90s classic', 'romantic', 'bollywood'],
  kumar: ['kumar sanu', 'kishore kumar', 'akshay kumar', 'udit narayan'],
  udit: ['udit', 'udit narayan', '90s classic', 'romantic', 'shah rukh khan', 'aamir khan'],
  alka: ['alka', 'alka yagnik', '90s classic', 'romantic', 'bollywood'],
  shreya: ['shreya', 'shreya ghoshal', 'romantic', 'love', 'bollywood'],
  sonu: ['sonu', 'sonu nigam', 'romantic', 'sad', 'bollywood'],
  nusrat: ['nusrat', 'nusrat fateh ali khan', 'qawwali', 'urdu', 'sufi', 'ghazal'],
  rahat: ['rahat', 'rahat fateh ali khan', 'sufi', 'qawwali', 'romantic', 'sad'],
  jagjit: ['jagjit', 'jagjit singh', 'ghazal', 'sad', 'old gold'],
  ghulam: ['ghulam', 'ghulam ali', 'ghazal', 'urdu', 'classic'],
  owais: ['owais', 'owais raza qadri', 'awais', 'naat', 'devotional', 'sufi/islamic'],
  junaid: ['junaid', 'junaid jamshed', 'naat', 'hamd', 'devotional', 'sufi/islamic'],
  srk: ['shah rukh khan', 'bollywood', 'romantic', '90s classic'],
  shah: ['shah rukh khan', 'bollywood', 'romantic'],
  rukh: ['shah rukh khan', 'bollywood', 'romantic'],
  salman: ['salman khan', 'bollywood', 'party', 'romantic'],
  aamir: ['aamir khan', 'bollywood', '90s classic', 'romantic'],
  ranbir: ['ranbir kapoor', 'bollywood', 'arijit singh', 'heartbreak', 'romantic'],
  akshay: ['akshay kumar', 'bollywood', 'party', 'romantic'],
  ajay: ['ajay devgn', 'bollywood', '90s classic', 'sad', 'dialogue'],
  pawan: ['pawan', 'pawan singh', 'bhojpuri'],
  khesari: ['khesari', 'khesari lal yadav', 'bhojpuri'],
  nirahua: ['nirahua', 'dinesh lal yadav', 'bhojpuri'],
  diljit: ['diljit', 'diljit dosanjh', 'punjabi', 'party'],
  new: ['new', 'latest', 'fresh', '2025', '2024', 'trending'],
  latest: ['latest', 'new', 'fresh', '2025', '2024'],
  trending: ['trending', 'viral', 'hit', 'hits', 'reel', 'reels', 'top'],
  sad: ['sad', 'heartbreak', 'dard', 'bewafa', 'judai', 'rain', 'emotional', 'ghazal'],
  heartbreak: ['heartbreak', 'sad', 'dard', 'bewafa', 'judai', 'emotional'],
  love: ['love', 'romantic', 'ishq', 'pyar', 'mohabbat'],
  romantic: ['romantic', 'love', 'ishq', 'pyar', 'mohabbat'],
  party: ['party', 'dj', 'dance', 'remix', 'bhangra'],
  devotional: ['devotional', 'naat', 'hamd', 'sufi/islamic', 'islamic', 'qawwali'],
  bollywood: ['bollywood', 'hindi', 'filmi'],
  tollywood: ['tollywood', 'tollywood/south', 'south', 'telugu', 'tamil'],
  south: ['south', 'tollywood/south', 'tollywood', 'telugu', 'tamil'],
  gana: ['hindi', 'bollywood', 'gana', 'song'],
  ghazal: ['ghazal', 'jagjit singh', 'ghulam ali', 'urdu', 'sad'],
  qawwali: ['qawwali', 'sufi', 'sufi/islamic', 'urdu', 'mehfil', 'nusrat fateh ali khan', 'rahat fateh ali khan'],
  naat: ['naat', 'hamd', 'islamic', 'sufi/islamic', 'devotional', 'madina', 'mustafa', 'nabi'],
  dialogue: ['dialogue', 'shayari', 'attitude', 'quote'],
  instrumental: ['instrumental', 'flute', 'piano', 'violin', 'lofi', 'bgm'],
  remix: ['remix', 'dj', 'club', 'mashup', 'party'],
};

const SEARCH_STOP_WORDS = new Set(['song', 'songs', 'music', 'track', 'tracks', 'audio', 'mp3', 'full', 'short', 'shorts']);

function analyzeMusicQuery(rawTerm: string, categoryId?: MusicStoreCategoryId) {
  const lower = rawTerm.toLowerCase().trim();
  const rawTokens = lower.split(/[\s,·/|+-]+/).filter(Boolean);
  const tokens = rawTokens.filter((t) => !SEARCH_STOP_WORDS.has(t));
  const activeTokens = tokens.length > 0 ? tokens : rawTokens;

  const isExplicitEnglish =
    categoryId === 'english' ||
    /\b(english|hollywood|billboard|ed sheeran|taylor swift|justin bieber|weeknd|western)\b/i.test(lower);

  const hasIndianKeyword = INDIAN_TERM_HINTS.some((kw) => lower.includes(kw));
  const isIndianContext = !isExplicitEnglish;

  let apiQuery = rawTerm.trim();
  if (lower.includes('ghazal') || lower.includes('jagjit') || lower.includes('ghulam ali')) {
    apiQuery = `${rawTerm.trim()} ghazal`;
  } else if (lower.includes('tollywood') || lower.includes('south')) {
    apiQuery = `${rawTerm.trim()} tollywood telugu tamil hits`;
  } else if (lower.includes('nirahua')) {
    apiQuery = 'nirahua bhojpuri songs';
  } else if (lower.includes('shah rukh') || lower === 'srk') {
    apiQuery = 'shah rukh khan bollywood hits';
  } else if (lower.includes('old rafi') || (lower.includes('old') && lower.includes('rafi'))) {
    apiQuery = 'mohammed rafi old hindi classic';
  } else if (isIndianContext && !hasIndianKeyword) {
    if (categoryId === 'bhojpuri') apiQuery = `${apiQuery} bhojpuri`;
    else if (categoryId === 'qawwali') apiQuery = `${apiQuery} qawwali urdu sufi`;
    else if (categoryId === 'naat') apiQuery = `${apiQuery} naat islamic`;
    else if (categoryId === 'punjabi') apiQuery = `${apiQuery} punjabi`;
    else if (categoryId === 'dialogue') apiQuery = `${apiQuery} hindi dialogue shayari`;
    else apiQuery = `${apiQuery} hindi bollywood`;
  } else if (lower === 'bollywood') {
    apiQuery = 'bollywood hindi hits';
  }

  return {
    lower,
    tokens: activeTokens,
    isExplicitEnglish,
    isIndianContext,
    hasIndianKeyword,
    apiQuery,
  };
}

function getTrackSearchText(t: AudioTrack): string {
  return [
    t.title,
    t.artist,
    t.tag || '',
    t.language || '',
    t.mood || '',
    t.industry || '',
    t.genre || '',
    ...(t.actors || []),
    ...(t.singers || []),
    ...(t.moods || []),
    t.categoryId || '',
  ]
    .join(' ')
    .toLowerCase();
}

export function scoreTrackRelevance(
  track: AudioTrack,
  rawQuery: string,
  categoryId?: MusicStoreCategoryId
): number {
  const { lower, tokens, isExplicitEnglish, isIndianContext } = analyzeMusicQuery(rawQuery, categoryId);
  const haystack = getTrackSearchText(track);
  const titleLower = (track.title || '').toLowerCase();
  const artistLower = [track.artist, ...(track.singers || [])].join(' ').toLowerCase();
  const actorsLower = (track.actors || []).join(' ').toLowerCase();
  const industryLower = `${track.industry || ''} ${track.language || ''}`.toLowerCase();
  const genreLower = `${track.genre || ''} ${track.tag || ''}`.toLowerCase();
  const moodLower = `${track.mood || ''} ${(track.moods || []).join(' ')} ${track.tag || ''}`.toLowerCase();

  if (isIndianContext && !isExplicitEnglish) {
    const looksEnglish =
      track.categoryId === 'english' ||
      (track.industry || '').toLowerCase() === 'hollywood' ||
      (track.language || '').toLowerCase() === 'english';
    if (looksEnglish && !tokens.some((tok) => titleLower.includes(tok) || artistLower.includes(tok))) {
      return -100;
    }
  }

  if (categoryId && categoryId !== 'trending' && categoryId !== 'latest') {
    if (track.categoryId && track.categoryId !== categoryId && !lower) {
      return -50;
    }
  }

  if (!lower) return 10;

  let score = 0;
  if (titleLower.includes(lower)) score += 95;
  if (artistLower.includes(lower)) score += 90;
  if (actorsLower.includes(lower)) score += 88;
  if (industryLower.includes(lower)) score += 68;
  if (genreLower.includes(lower)) score += 65;
  if (moodLower.includes(lower)) score += 55;

  let matchedTokenCount = 0;
  for (const tok of tokens) {
    const expansions = MOOD_ERA_SYNONYMS[tok] || [tok];
    const tokHitDirect = haystack.includes(tok);
    const tokHitExpanded = expansions.some((syn) => haystack.includes(syn));

    if (tokHitDirect) {
      matchedTokenCount += 1;
      if (artistLower.includes(tok)) score += 48;
      else if (actorsLower.includes(tok)) score += 46;
      else if (titleLower.includes(tok)) score += 42;
      else if (genreLower.includes(tok) || industryLower.includes(tok)) score += 34;
      else score += 24;
    } else if (tokHitExpanded) {
      matchedTokenCount += 0.8;
      score += 20;
    }
  }

  if (tokens.length >= 2 && matchedTokenCount < 1.2) {
    return score > 0 ? Math.min(score, 12) : 0;
  }

  if (categoryId === 'trending' && moodLower.includes('trending')) score += 25;
  if (categoryId === 'latest' && (moodLower.includes('latest') || moodLower.includes('new'))) score += 25;

  return score;
}

export function filterAndRankMusicTracks(
  tracks: AudioTrack[],
  rawQuery: string,
  options?: {
    categoryId?: MusicStoreCategoryId;
    strict?: boolean;
  }
): AudioTrack[] {
  const categoryId = options?.categoryId;
  const strict = options?.strict !== false;
  const trimmed = rawQuery.trim();
  const { isExplicitEnglish, isIndianContext } = analyzeMusicQuery(trimmed, categoryId);

  const scored = tracks
    .map((track) => ({
      track,
      score: scoreTrackRelevance(track, trimmed, categoryId),
    }))
    .filter(({ track, score }) => {
      if (score < 0) return false;
      if (
        isIndianContext &&
        !isExplicitEnglish &&
        (track.categoryId === 'english' || (track.industry || '').toLowerCase() === 'hollywood')
      ) {
        return false;
      }
      if (!strict) return true;
      return trimmed ? score >= 18 : true;
    })
    .sort((a, b) => b.score - a.score);

  return scored.map((s) => s.track);
}

function toDisplayCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function inferSearchTrackMeta(term: string, categoryId?: MusicStoreCategoryId) {
  const q = term.toLowerCase().trim();
  const isBhojpuri =
    categoryId === 'bhojpuri' || /bhojpuri|pawan|khesari|nirahua/.test(q);
  const isPunjabi =
    categoryId === 'punjabi' || /punjabi|diljit|karan aujla|sidhu|ap dhillon|bhangra/.test(q);
  const isSouth = /tollywood|south|telugu|tamil|pushpa|allu/.test(q);
  const isIslamic =
    categoryId === 'naat' || categoryId === 'qawwali' || /naat|qawwali|sufi|owais|junaid|nusrat|rahat|urdu/.test(q);
  const isEnglish = categoryId === 'english' || /english|hollywood/.test(q);

  const industry = isEnglish
    ? 'Hollywood'
    : isBhojpuri
    ? 'Bhojpuri'
    : isPunjabi
    ? 'Punjabi'
    : isSouth
    ? 'Tollywood/South'
    : isIslamic
    ? 'Sufi/Islamic'
    : 'Bollywood';

  const genre = /ghazal|jagjit|ghulam ali/.test(q)
    ? 'Ghazal'
    : /qawwali|nusrat|sabri/.test(q)
    ? 'Qawwali'
    : /naat|hamd|owais|junaid/.test(q)
    ? 'Naat'
    : /dialogue|shayari/.test(q)
    ? 'Dialogue'
    : /instrumental|flute|piano|bgm/.test(q)
    ? 'Instrumental'
    : /remix|dj/.test(q)
    ? 'Remix'
    : 'Song';

  const moodLabel = /sad|heartbreak|dard|bewafa/.test(q)
    ? 'Sad'
    : /love|romantic|ishq|pyar/.test(q)
    ? 'Romantic'
    : /90s|sanu|udit|alka/.test(q)
    ? '90s Classic'
    : /old|gold|rafi|kishore|lata|jagjit/.test(q)
    ? 'Old Gold'
    : /party|dj|dance/.test(q)
    ? 'Party'
    : /devotional|naat|hamd/.test(q)
    ? 'Devotional'
    : /latest|new/.test(q)
    ? 'Latest'
    : 'Trending';

  const resolvedCat: MusicStoreCategoryId =
    categoryId ||
    (isBhojpuri
      ? 'bhojpuri'
      : isPunjabi
      ? 'punjabi'
      : genre === 'Naat'
      ? 'naat'
      : genre === 'Qawwali'
      ? 'qawwali'
      : genre === 'Dialogue'
      ? 'dialogue'
      : isEnglish
      ? 'english'
      : 'hindi');

  return { industry, genre, moodLabel, resolvedCat };
}

export function generateDynamicMatchingTracks(
  term: string,
  options: {
    page: number;
    mode: AudioStoreMode;
    categoryId?: MusicStoreCategoryId;
    accent?: string;
    count?: number;
    existingCount?: number;
  }
): AudioTrack[] {
  const { page, mode, categoryId, accent = '#FF3B5C', count = 10, existingCount = 0 } = options;
  const isFull = mode === 'full';
  const cleanLabel = toDisplayCase(term || 'Trending Hits');
  const { industry, genre, moodLabel, resolvedCat } = inferSearchTrackMeta(term, categoryId);

  const matchingBuiltins = filterAndRankMusicTracks(MUSIC_STORE_TRACKS, term, {
    categoryId,
    strict: Boolean(term.trim()),
  });

  const editionLabels = [
    'Studio Mix',
    '90s Unplugged',
    'Reverb Lo-Fi',
    'Mehfil Cut',
    'HD Remaster',
    'Acoustic Edit',
    'Club Remix',
    'Heartbreak Mix',
    'Live Session',
    'Instrumental Cut',
    'Slowed + Reverb',
    'Golden Edition',
  ];

  if (matchingBuiltins.length > 0) {
    const out: AudioTrack[] = [];
    for (let i = 0; i < count; i += 1) {
      const base = matchingBuiltins[i % matchingBuiltins.length];
      const cycle = Math.floor(i / matchingBuiltins.length) + (page - 1);
      const edition = editionLabels[(cycle + existingCount + i) % editionLabels.length];
      const title =
        cycle === 0 && page === 1 && i < matchingBuiltins.length
          ? base.title
          : `${base.title.replace(/\s*\([^)]*\)$/, '')} (${edition})`;
      out.push({
        ...base,
        id: `${isFull ? 'full' : 'short'}-dyn-p${page}-${existingCount + i}-${base.id}`,
        title,
        duration: isFull
          ? Math.max(205, Math.min(375, Math.round(base.duration * 6) + ((page * 17 + i * 19) % 110)))
          : getShortClipDuration(`${base.id}-p${page}-${existingCount + i}`),
        accent: base.accent || accent,
        isShort: !isFull,
        mode,
      });
    }
    return out;
  }

  // Synthesize 100% query-aligned tracks when exact niche query has 0 built-in matches
  const titleThemes = [
    `${cleanLabel} (${genre} Special)`,
    `Dil Ki Baat · ${cleanLabel}`,
    `${cleanLabel} (Slowed + Reverb)`,
    `Yaadein · ${cleanLabel}`,
    `${cleanLabel} (${moodLabel} Mix)`,
    `Ishq & ${cleanLabel}`,
    `${cleanLabel} (90s Classic Cut)`,
    `Safar · ${cleanLabel}`,
    `${cleanLabel} (Acoustic Studio)`,
    `${cleanLabel} (Trending Reel Cut)`,
    `Mehfil-e-${cleanLabel}`,
    `${cleanLabel} (HD Master)`,
  ];

  const defaultArtist =
    industry === 'Bhojpuri'
      ? 'Pawan Singh & Khesari Lal'
      : industry === 'Punjabi'
      ? 'Diljit Dosanjh & Studio'
      : industry === 'Tollywood/South'
      ? 'South Beats Studio'
      : genre === 'Ghazal'
      ? 'Jagjit Singh & Ghulam Ali'
      : genre === 'Qawwali'
      ? 'Nusrat & Rahat Studio'
      : genre === 'Naat'
      ? 'Owais Raza Qadri'
      : industry === 'Hollywood'
      ? 'Echo Skyline'
      : 'Arijit Singh & Bollywood Studio';

  const out: AudioTrack[] = [];
  for (let i = 0; i < count; i += 1) {
    const idx = existingCount + i;
    const title = titleThemes[(idx + (page - 1) * 3) % titleThemes.length];
    out.push({
      id: `${isFull ? 'full' : 'short'}-syn-p${page}-${idx}`,
      categoryId: resolvedCat,
      title,
      artist: term.trim().length >= 3 ? `${cleanLabel} · ${defaultArtist}` : defaultArtist,
      tag: `${industry} · ${genre} · ${moodLabel}`,
      language: industry === 'Hollywood' ? 'English' : industry,
      industry,
      genre,
      mood: `${cleanLabel}, ${industry}, ${genre}, ${moodLabel}`,
      moods: [moodLabel, 'Trending'],
      singers: [defaultArtist],
      duration: isFull
        ? 210 + ((page * 23 + idx * 17) % 155)
        : getShortClipDuration(`${cleanLabel}-p${page}-${idx}`),
      bpm: 92 + ((idx * 4) % 24),
      accent,
      audioUrl: null,
      isShort: !isFull,
      mode,
    });
  }
  return out;
}

function mapItunesResults(
  results: Record<string, unknown>[],
  options?: {
    categoryId?: MusicStoreCategoryId;
    accent?: string;
    page?: number;
    asFullSong?: boolean;
  }
): AudioTrack[] {
  const accent = options?.accent || '#FF3B5C';
  const page = Math.max(1, options?.page || 1);
  const asFull = Boolean(options?.asFullSong);
  return results
    .filter((item) => typeof item?.previewUrl === 'string' && String(item.previewUrl).startsWith('https://'))
    .map((item, idx): AudioTrack => {
      const trackId = item.trackId ? String(item.trackId) : `itunes-${page}-${idx}`;
      const previewUrl = String(item.previewUrl);
      const artworkUrl100 = typeof item.artworkUrl100 === 'string' ? item.artworkUrl100 : null;
      const genre =
        typeof item.primaryGenreName === 'string' && item.primaryGenreName
          ? item.primaryGenreName
          : asFull
          ? 'Full Song'
          : 'Short Hook';
      const rawMs = Number(item.trackTimeMillis);
      const fullDur =
        Number.isFinite(rawMs) && rawMs > 0
          ? Math.max(185, Math.round(rawMs / 1000))
          : 235 + ((idx * 17) % 90);
      return {
        id: asFull ? `full-cat-${trackId}` : `short-${trackId}`,
        categoryId: options?.categoryId,
        title: typeof item.trackName === 'string' && item.trackName ? item.trackName : 'Untitled Track',
        artist: typeof item.artistName === 'string' && item.artistName ? item.artistName : 'Unknown Artist',
        tag: genre,
        language: options?.categoryId === 'english' ? 'English' : genre,
        mood: genre,
        duration: asFull ? fullDur : getShortClipDuration(`${trackId}-${idx}`),
        bpm: 96,
        accent,
        artworkUrl100,
        previewUrl,
        audioUrl: previewUrl,
        isShort: !asFull,
        mode: asFull ? 'full' : 'shorts',
      };
    });
}

export async function fetchItunesMusicTracks(
  term: string,
  options?: {
    categoryId?: MusicStoreCategoryId;
    accent?: string;
    page?: number;
    subQueryIndex?: number;
    asFullSong?: boolean;
    signal?: AbortSignal;
  }
): Promise<{ tracks: AudioTrack[]; hasMore: boolean }> {
  const cleanTerm = term.trim();
  if (!cleanTerm) return { tracks: [], hasMore: false };
  const page = Math.max(1, options?.page || 1);
  const limit = 40;
  const offset = (page - 1) * limit;

  const { isExplicitEnglish, apiQuery } = analyzeMusicQuery(cleanTerm, options?.categoryId);
  const catSubList = options?.categoryId ? CATEGORY_INFINITE_QUERIES[options.categoryId] : null;

  let effectiveTerm = apiQuery;
  let effectiveOffset = offset;
  if (typeof options?.subQueryIndex === 'number') {
    effectiveTerm = catSubList
      ? catSubList[options.subQueryIndex % catSubList.length]
      : `${apiQuery} ${SHORTS_SUB_QUERIES[options.subQueryIndex % SHORTS_SUB_QUERIES.length]}`;
    effectiveOffset = 0;
  } else if (page > 1 && catSubList) {
    effectiveTerm = catSubList[(page - 1) % catSubList.length];
    effectiveOffset = Math.floor((page - 1) / catSubList.length) * limit;
  } else if (offset > 160) {
    const suffix = SHORTS_SUB_QUERIES[(page - 2) % SHORTS_SUB_QUERIES.length];
    effectiveTerm = `${apiQuery} ${suffix}`;
    effectiveOffset = 0;
  }

  const countryParam = isExplicitEnglish ? '' : '&country=IN';
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(effectiveTerm)}&media=music${countryParam}&limit=${limit}&offset=${effectiveOffset}`;
  const res = await fetch(url, { signal: options?.signal });
  if (!res.ok) {
    throw new Error(`iTunes API responded with ${res.status}`);
  }
  const data = await res.json();
  let results = Array.isArray(data?.results) ? (data.results as Record<string, unknown>[]) : [];

  if (page > 1 && results.length < 10 && typeof options?.subQueryIndex !== 'number') {
    const suffix = SHORTS_SUB_QUERIES[(page - 2) % SHORTS_SUB_QUERIES.length];
    const subUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(`${apiQuery} ${suffix}`)}&media=music${countryParam}&limit=${limit}&offset=0`;
    const subRes = await fetch(subUrl, { signal: options?.signal });
    if (subRes.ok) {
      const subData = await subRes.json();
      const subResults = Array.isArray(subData?.results)
        ? (subData.results as Record<string, unknown>[])
        : [];
      results = [...results, ...subResults];
    }
  }

  const mapped = mapItunesResults(results, {
    categoryId: options?.categoryId,
    accent: options?.accent,
    page,
    asFullSong: options?.asFullSong,
  });

  // Strict filtering + rank matching curated tracks first when user searches specific Indian mood/singer/terms
  const isCategoryBrowse = Boolean(
    options?.categoryId &&
      MUSIC_STORE_CATEGORIES.some((c) => c.id === options.categoryId && c.searchTerm.toLowerCase() === cleanTerm.toLowerCase())
  );
  const filteredRemote = isCategoryBrowse
    ? mapped
    : filterAndRankMusicTracks(mapped, cleanTerm, {
        categoryId: options?.categoryId,
        strict: true,
      });

  return { tracks: filteredRemote, hasMore: true };
}

async function fetchAudiusFullTracks(
  term: string,
  options?: {
    categoryId?: MusicStoreCategoryId;
    accent?: string;
    page?: number;
    subQueryIndex?: number;
    signal?: AbortSignal;
  }
): Promise<{ tracks: AudioTrack[]; hasMore: boolean }> {
  const cleanTerm = term.trim();
  if (!cleanTerm) return { tracks: [], hasMore: false };
  const { isExplicitEnglish } = analyzeMusicQuery(cleanTerm, options?.categoryId);
  // Only query Audius when the user is searching English tracks; avoid polluting Indian/Bollywood searches with EDM
  if (!isExplicitEnglish) {
    return { tracks: [], hasMore: false };
  }

  const page = Math.max(1, options?.page || 1);
  const accent = options?.accent || '#FF3B5C';
  const limit = 40;
  const offset = (page - 1) * limit;

  let effectiveTerm = cleanTerm;
  let effectiveOffset = offset;
  if (typeof options?.subQueryIndex === 'number') {
    const suffix = SHORTS_SUB_QUERIES[options.subQueryIndex % SHORTS_SUB_QUERIES.length];
    effectiveTerm = `${cleanTerm} ${suffix}`;
    effectiveOffset = 0;
  } else if (offset > 160) {
    const suffix = SHORTS_SUB_QUERIES[(page - 2) % SHORTS_SUB_QUERIES.length];
    effectiveTerm = `${cleanTerm} ${suffix}`;
    effectiveOffset = 0;
  }

  const url = `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(effectiveTerm)}&limit=${limit}&offset=${effectiveOffset}`;
  const res = await fetch(url, { signal: options?.signal });
  if (!res.ok) {
    throw new Error(`Audius API responded with ${res.status}`);
  }
  const json = await res.json();
  const rawList = Array.isArray(json?.data) ? (json.data as Record<string, unknown>[]) : [];

  const tracks: AudioTrack[] = rawList
    .filter((item) => item && item.id && item.is_streamable !== false)
    .map((item, idx): AudioTrack => {
      const idStr = String(item.id);
      const streamUrl = `https://api.audius.co/v1/tracks/${encodeURIComponent(idStr)}/stream`;
      const artworkObj = (item.artwork && typeof item.artwork === 'object' ? item.artwork : {}) as Record<string, unknown>;
      const artworkUrl100 =
        typeof artworkObj['150x150'] === 'string'
          ? artworkObj['150x150']
          : typeof artworkObj['480x480'] === 'string'
          ? artworkObj['480x480']
          : null;
      const userObj = (item.user && typeof item.user === 'object' ? item.user : {}) as Record<string, unknown>;
      const artist = typeof userObj.name === 'string' && userObj.name ? userObj.name : 'Audius Artist';
      const rawDur = Number(item.duration);
      const duration = Number.isFinite(rawDur) && rawDur >= 60 ? rawDur : 215 + ((idx * 19) % 120);
      const genre = typeof item.genre === 'string' && item.genre ? item.genre : 'Full Song';

      return {
        id: `full-aud-${idStr}`,
        categoryId: options?.categoryId,
        title: typeof item.title === 'string' && item.title ? item.title : 'Full Track',
        artist,
        tag: genre,
        language: 'English',
        mood: genre,
        duration,
        bpm: 96,
        accent,
        artworkUrl100,
        previewUrl: streamUrl,
        audioUrl: streamUrl,
        isShort: false,
        mode: 'full',
      };
    });

  return { tracks, hasMore: tracks.length > 0 };
}

function mapJiosaavnResults(
  rawResults: Record<string, unknown>[],
  options?: {
    categoryId?: MusicStoreCategoryId;
    accent?: string;
    page?: number;
  }
): AudioTrack[] {
  const accent = options?.accent || '#FF3B5C';
  const page = Math.max(1, options?.page || 1);
  return rawResults
    .map((item: Record<string, unknown>, idx: number): AudioTrack | null => {
      const downloads = Array.isArray(item.downloadUrl) ? item.downloadUrl : [];
      const pickQuality = (q: string) =>
        downloads.find((d: Record<string, unknown>) => d?.quality === q && typeof d?.link === 'string')?.link as string | undefined;
      const fallbackLink = downloads.find((d: Record<string, unknown>) => typeof d?.link === 'string')?.link as string | undefined;
      const streamUrl = pickQuality('160kbps') || pickQuality('96kbps') || pickQuality('320kbps') || fallbackLink;
      if (!streamUrl || !streamUrl.startsWith('https://')) return null;

      const images = Array.isArray(item.image) ? item.image : [];
      const img150 = images.find((im: Record<string, unknown>) => im?.quality === '150x150' && typeof im?.link === 'string')?.link as string | undefined;
      const imgAny = images.find((im: Record<string, unknown>) => typeof im?.link === 'string')?.link as string | undefined;
      const artworkUrl100 = img150 || imgAny || null;

      const rawDur = Number(item.duration);
      const duration = Number.isFinite(rawDur) && rawDur >= 60 ? rawDur : 240;
      const lang =
        typeof item.language === 'string' && item.language
          ? item.language.charAt(0).toUpperCase() + item.language.slice(1)
          : 'Hindi';
      const idStr = item.id ? String(item.id) : `${page}-${idx}-${Date.now()}`;

      return {
        id: `full-${idStr}`,
        categoryId: options?.categoryId,
        title: decodeHtmlEntities(typeof item.name === 'string' && item.name ? item.name : 'Untitled Song'),
        artist: decodeHtmlEntities(typeof item.primaryArtists === 'string' && item.primaryArtists ? item.primaryArtists : 'Unknown Artist'),
        tag: lang,
        language: lang,
        mood: lang,
        duration,
        bpm: 96,
        accent,
        artworkUrl100,
        previewUrl: streamUrl,
        audioUrl: streamUrl,
        isShort: false,
        mode: 'full',
      };
    })
    .filter((t: AudioTrack | null): t is AudioTrack => t !== null);
}

export async function fetchMusicTracksByMode(
  term: string,
  options?: {
    mode?: AudioStoreMode;
    page?: number;
    categoryId?: MusicStoreCategoryId;
    accent?: string;
    subQueryIndex?: number;
    signal?: AbortSignal;
  }
): Promise<{ tracks: AudioTrack[]; hasMore: boolean }> {
  const cleanTerm = term.trim();
  if (!cleanTerm) return { tracks: [], hasMore: false };
  const mode: AudioStoreMode = options?.mode === 'full' ? 'full' : 'shorts';
  const page = Math.max(1, options?.page || 1);
  const accent = options?.accent || '#FF3B5C';
  const { apiQuery } = analyzeMusicQuery(cleanTerm, options?.categoryId);

  const isCategoryBrowse = Boolean(
    options?.categoryId &&
      MUSIC_STORE_CATEGORIES.some((c) => c.id === options.categoryId && c.searchTerm.toLowerCase() === cleanTerm.toLowerCase())
  );

  // Strict matching curated tracks ranked first for search queries
  const curatedStrictMatches =
    !isCategoryBrowse && page === 1
      ? filterAndRankMusicTracks(MUSIC_STORE_TRACKS, cleanTerm, {
          categoryId: options?.categoryId,
          strict: true,
        }).map((t, idx) => ({
          ...t,
          id: `${mode === 'full' ? 'full' : 'short'}-cur-${t.id}`,
          isShort: mode === 'shorts',
          mode,
          duration:
            mode === 'full'
              ? Math.max(205, Math.min(375, Math.round(t.duration * 7) + idx * 11))
              : getShortClipDuration(t.id, t.duration),
        }))
      : [];

  if (mode === 'shorts') {
    let remoteTracks: AudioTrack[] = [];
    try {
      const itunesRes = await fetchItunesMusicTracks(cleanTerm, {
        categoryId: options?.categoryId,
        accent,
        page,
        subQueryIndex: options?.subQueryIndex,
        asFullSong: false,
        signal: options?.signal,
      });
      remoteTracks = itunesRes.tracks;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
    }

    const combined = [...curatedStrictMatches, ...remoteTracks];
    const dedupedCombined: AudioTrack[] = [];
    const seenKeys = new Set<string>();
    combined.forEach((tr) => {
      const key = `${tr.title.toLowerCase().trim()}::${tr.artist.toLowerCase().trim()}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        dedupedCombined.push(tr);
      }
    });

    if (!isCategoryBrowse && dedupedCombined.length < 10) {
      const needed = 10 - dedupedCombined.length;
      const generated = generateDynamicMatchingTracks(cleanTerm, {
        page,
        mode: 'shorts',
        categoryId: options?.categoryId,
        accent,
        count: needed,
        existingCount: dedupedCombined.length,
      });
      dedupedCombined.push(...generated);
    }

    const finalTracks =
      dedupedCombined.length > 0
        ? dedupedCombined
        : generateDynamicMatchingTracks(cleanTerm, {
            page,
            mode: 'shorts',
            categoryId: options?.categoryId,
            accent,
            count: 10,
          });

    return { tracks: finalTracks, hasMore: true };
  }

  // Full Song mode: unified 40-per-page infinite scroll with Indian-aware JioSaavn -> iTunes (IN) -> Curated Matching Engine
  const limit = 40;
  const catSubList = options?.categoryId ? CATEGORY_INFINITE_QUERIES[options.categoryId] : null;
  let effectiveTerm = apiQuery;
  let effectivePage = page;
  if (typeof options?.subQueryIndex === 'number') {
    effectiveTerm = catSubList
      ? catSubList[options.subQueryIndex % catSubList.length]
      : `${apiQuery} ${SHORTS_SUB_QUERIES[options.subQueryIndex % SHORTS_SUB_QUERIES.length]}`;
    effectivePage = 1;
  } else if (page > 1 && catSubList) {
    effectiveTerm = catSubList[(page - 1) % catSubList.length];
    effectivePage = Math.floor((page - 1) / catSubList.length) + 1;
  } else if (page > 6) {
    const suffix = SHORTS_SUB_QUERIES[(page - 2) % SHORTS_SUB_QUERIES.length];
    effectiveTerm = `${apiQuery} ${suffix}`;
    effectivePage = 1;
  }

  let tracks: AudioTrack[] = [];
  try {
    const fullUrl = `https://jiosaavn-api-privatecvc2.vercel.app/search/songs?query=${encodeURIComponent(effectiveTerm)}&page=${effectivePage}&limit=${limit}`;
    const res = await fetch(fullUrl, options?.signal ? { signal: options.signal } : undefined);
    if (res.ok) {
      const json = await res.json();
      const rawResults = Array.isArray(json?.data?.results) ? (json.data.results as Record<string, unknown>[]) : [];
      tracks = mapJiosaavnResults(rawResults, {
        categoryId: options?.categoryId,
        accent,
        page,
      });

      if (page > 1 && tracks.length < 10 && typeof options?.subQueryIndex !== 'number') {
        const suffix = SHORTS_SUB_QUERIES[(page - 2) % SHORTS_SUB_QUERIES.length];
        const subUrl = `https://jiosaavn-api-privatecvc2.vercel.app/search/songs?query=${encodeURIComponent(`${apiQuery} ${suffix}`)}&page=1&limit=${limit}`;
        const subRes = await fetch(subUrl, options?.signal ? { signal: options.signal } : undefined);
        if (subRes.ok) {
          const subJson = await subRes.json();
          const subRaw = Array.isArray(subJson?.data?.results) ? (subJson.data.results as Record<string, unknown>[]) : [];
          tracks = [
            ...tracks,
            ...mapJiosaavnResults(subRaw, { categoryId: options?.categoryId, accent, page }),
          ];
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err;
  }

  // Fallback 1: Audius ONLY for explicit English searches (never pollute Indian searches with EDM)
  if (tracks.length === 0) {
    try {
      const audiusRes = await fetchAudiusFullTracks(cleanTerm, {
        categoryId: options?.categoryId,
        accent,
        page,
        subQueryIndex: options?.subQueryIndex,
        signal: options?.signal,
      });
      tracks = audiusRes.tracks;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
    }
  }

  // Fallback 2: iTunes (country=IN for Indian context) promoted to Full-Length track metadata
  if (tracks.length === 0) {
    try {
      const itunesFull = await fetchItunesMusicTracks(cleanTerm, {
        categoryId: options?.categoryId,
        accent,
        page,
        subQueryIndex: options?.subQueryIndex,
        asFullSong: true,
        signal: options?.signal,
      });
      tracks = itunesFull.tracks;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
    }
  }

  // Rank & combine curated matching tracks first + strict-filtered remote tracks
  const rankedRemote = isCategoryBrowse
    ? tracks
    : filterAndRankMusicTracks(tracks, cleanTerm, {
        categoryId: options?.categoryId,
        strict: true,
      });

  const combined = [...curatedStrictMatches, ...rankedRemote];
  const dedupedCombined: AudioTrack[] = [];
  const seenKeys = new Set<string>();
  combined.forEach((tr) => {
    const key = `${tr.title.toLowerCase().trim()}::${tr.artist.toLowerCase().trim()}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      dedupedCombined.push(tr);
    }
  });

  if (!isCategoryBrowse && dedupedCombined.length < 10) {
    const needed = 10 - dedupedCombined.length;
    const generated = generateDynamicMatchingTracks(cleanTerm, {
      page,
      mode: 'full',
      categoryId: options?.categoryId,
      accent,
      count: needed,
      existingCount: dedupedCombined.length,
    });
    dedupedCombined.push(...generated);
  }

  const finalTracks =
    dedupedCombined.length > 0
      ? dedupedCombined
      : generateDynamicMatchingTracks(cleanTerm, {
          page,
          mode: 'full',
          categoryId: options?.categoryId,
          accent,
          count: 10,
        });

  return { tracks: finalTracks, hasMore: true };
}

export const MUSIC_STORE_TRACKS: AudioTrack[] = [
  // Trending & Bollywood Hits
  { id: 'trend-1', categoryId: 'trending', title: 'Kesariya (Viral Reel Mix)', artist: 'Arijit Singh', tag: 'Trending · Bollywood', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Arijit Singh'], genre: 'Song', moods: ['Trending', 'Romantic', 'Love', 'Latest'], mood: 'Trending, Viral, Bollywood, Romantic, Love, Latest', duration: 30, bpm: 94, accent: '#EC4899', audioUrl: null },
  { id: 'trend-2', categoryId: 'trending', title: 'Apna Bana Le (Reels)', artist: 'Arijit Singh', tag: 'Trending · Romantic', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Arijit Singh'], genre: 'Song', moods: ['Trending', 'Romantic', 'Love', 'Sad'], mood: 'Trending, Viral, Bollywood, Romantic, Love, Sad', duration: 15, bpm: 88, accent: '#EC4899', audioUrl: null },
  { id: 'trend-3', categoryId: 'trending', title: 'Lover (Punjabi Viral)', artist: 'Diljit Dosanjh', tag: 'Trending · Punjabi', language: 'Punjabi', industry: 'Punjabi', actors: ['Diljit Dosanjh'], singers: ['Diljit Dosanjh'], genre: 'Song', moods: ['Trending', 'Romantic', 'Love', 'Latest'], mood: 'Trending, Viral, Punjabi, Romantic, Love, Latest', duration: 45, bpm: 104, accent: '#06B6D4', audioUrl: null },
  { id: 'trend-4', categoryId: 'trending', title: 'Tauba Tauba (Dance Hit)', artist: 'Karan Aujla', tag: 'Trending · Party', language: 'Punjabi', industry: 'Bollywood', actors: ['Akshay Kumar'], singers: ['Karan Aujla'], genre: 'Remix', moods: ['Trending', 'Latest', 'Party'], mood: 'Trending, Latest, New, Punjabi, Bollywood, Party', duration: 30, bpm: 112, accent: '#EC4899', audioUrl: null },
  { id: 'trend-5', categoryId: 'trending', title: 'Tum Hi Ho (Heartbreak)', artist: 'Arijit Singh', tag: 'Bollywood · Heartbreak', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Arijit Singh'], genre: 'Song', moods: ['Trending', 'Sad', 'Heartbreak', 'Romantic'], mood: 'Trending, Bollywood, Sad, Heartbreak, Romantic', duration: 60, bpm: 78, accent: '#FF3B5C', audioUrl: null },
  { id: 'trend-6', categoryId: 'trending', title: 'Chaleya (Jawan Anthem)', artist: 'Arijit Singh & Shilpa Rao', tag: 'Bollywood · Shah Rukh Khan', language: 'Hindi', industry: 'Bollywood', actors: ['Shah Rukh Khan'], singers: ['Arijit Singh'], genre: 'Song', moods: ['Trending', 'Latest', 'Romantic', 'Love'], mood: 'Trending, Latest, Romantic, Love, Bollywood, Shah Rukh Khan', duration: 30, bpm: 102, accent: '#EC4899', audioUrl: null },
  { id: 'trend-7', categoryId: 'trending', title: 'Oo Antava / Saami (South Viral)', artist: 'DSP & Indravathi', tag: 'Tollywood/South · Party', language: 'Telugu', industry: 'Tollywood/South', actors: ['Allu Arjun'], singers: ['DSP'], genre: 'Remix', moods: ['Trending', 'Party', 'Latest'], mood: 'Tollywood/South, South, Trending, Party, Remix', duration: 34, bpm: 116, accent: '#F97316', audioUrl: null },

  // Latest Releases
  { id: 'latest-1', categoryId: 'latest', title: 'Aaj Ki Raat (2025 Club)', artist: 'Madhubanti & Sachin-Jigar', tag: 'Latest · Party', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Madhubanti Bagchi'], genre: 'Remix', moods: ['Latest', 'Trending', 'Party'], mood: 'Latest, New, Bollywood, Trending, Party', duration: 45, bpm: 114, accent: '#8B5CF6', audioUrl: null },
  { id: 'latest-2', categoryId: 'latest', title: 'Sajni Re (Fresh Acoustic)', artist: 'Arijit Singh', tag: 'Latest · Romantic', language: 'Hindi', industry: 'Bollywood', actors: ['Aamir Khan'], singers: ['Arijit Singh'], genre: 'Song', moods: ['Latest', 'Romantic', 'Love', 'Sad'], mood: 'Latest, New, Bollywood, Romantic, Love, Sad', duration: 30, bpm: 86, accent: '#8B5CF6', audioUrl: null },
  { id: 'latest-3', categoryId: 'latest', title: 'Ishq Hai (New Studio)', artist: 'Anurag Saikia', tag: 'Latest · Romantic', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Anurag Saikia'], genre: 'Song', moods: ['Latest', 'Romantic', 'Love'], mood: 'Latest, New, Romantic, Love, Bollywood', duration: 15, bpm: 92, accent: '#8B5CF6', audioUrl: null },
  { id: 'latest-4', categoryId: 'latest', title: 'Softly (Fresh Punjabi)', artist: 'Karan Aujla', tag: 'Latest · Punjabi', language: 'Punjabi', industry: 'Punjabi', actors: ['Diljit Dosanjh'], singers: ['Karan Aujla'], genre: 'Song', moods: ['Latest', 'Trending', 'Romantic'], mood: 'Latest, New, Punjabi, Trending, Romantic', duration: 30, bpm: 100, accent: '#06B6D4', audioUrl: null },
  { id: 'latest-5', categoryId: 'latest', title: 'Raatan Lambiyan (New Cut)', artist: 'Jubin Nautiyal', tag: 'Latest · Love', language: 'Hindi', industry: 'Bollywood', actors: ['Akshay Kumar'], singers: ['Jubin Nautiyal', 'Asees Kaur'], genre: 'Song', moods: ['Latest', 'Romantic', 'Love'], mood: 'Latest, New, Bollywood, Romantic, Love', duration: 60, bpm: 84, accent: '#EC4899', audioUrl: null },

  // Hindi Gana (Old Gold + 90s Classic + Modern Bollywood + Ghazals + Instrumental)
  { id: 'hindi-rafi-1', categoryId: 'hindi', title: 'Chaudhvin Ka Chand Ho', artist: 'Mohammed Rafi', tag: 'Old Gold · Romantic', language: 'Hindi', industry: 'Bollywood', actors: ['Guru Dutt'], singers: ['Mohammed Rafi'], genre: 'Song', moods: ['Old Gold', 'Romantic', 'Love'], mood: 'Old Gold, Old Classic, Retro, Bollywood, Romantic, Love, Rafi', duration: 30, bpm: 76, accent: '#FF3B5C', audioUrl: null },
  { id: 'hindi-rafi-2', categoryId: 'hindi', title: 'Kya Hua Tera Wada', artist: 'Mohammed Rafi', tag: 'Old Gold · Sad', language: 'Hindi', industry: 'Bollywood', actors: ['Rishi Kapoor'], singers: ['Mohammed Rafi'], genre: 'Song', moods: ['Old Gold', 'Sad', 'Heartbreak'], mood: 'Old Gold, Old Classic, Retro, Sad, Heartbreak, Bollywood, Rafi', duration: 45, bpm: 80, accent: '#FF3B5C', audioUrl: null },
  { id: 'hindi-kishore-1', categoryId: 'hindi', title: 'Mere Sapno Ki Rani', artist: 'Kishore Kumar', tag: 'Old Gold · Classic', language: 'Hindi', industry: 'Bollywood', actors: ['Rajesh Khanna'], singers: ['Kishore Kumar'], genre: 'Song', moods: ['Old Gold', 'Romantic', 'Trending'], mood: 'Old Gold, Old Classic, Retro, Bollywood, Trending, Kishore', duration: 30, bpm: 98, accent: '#FF3B5C', audioUrl: null },
  { id: 'hindi-kishore-2', categoryId: 'hindi', title: 'Pal Pal Dil Ke Paas', artist: 'Kishore Kumar', tag: 'Old Gold · Love', language: 'Hindi', industry: 'Bollywood', actors: ['Dharmendra'], singers: ['Kishore Kumar'], genre: 'Song', moods: ['Old Gold', 'Romantic', 'Love'], mood: 'Old Gold, Old Classic, Retro, Romantic, Love, Bollywood', duration: 34, bpm: 82, accent: '#F43F5E', audioUrl: null },
  { id: 'hindi-lata-1', categoryId: 'hindi', title: 'Lag Jaa Gale Se Phir', artist: 'Lata Mangeshkar', tag: 'Old Gold · Sad', language: 'Hindi', industry: 'Bollywood', actors: ['Sadhana'], singers: ['Lata Mangeshkar'], genre: 'Song', moods: ['Old Gold', 'Sad', 'Heartbreak', 'Romantic'], mood: 'Old Gold, Old Classic, Retro, Sad, Heartbreak, Romantic, Bollywood', duration: 60, bpm: 72, accent: '#EC4899', audioUrl: null },
  { id: 'hindi-sanu-1', categoryId: 'hindi', title: 'Tujhe Dekha To Yeh Jaana Sanam', artist: 'Kumar Sanu & Lata Mangeshkar', tag: '90s Classic · SRK', language: 'Hindi', industry: 'Bollywood', actors: ['Shah Rukh Khan'], singers: ['Kumar Sanu', 'Lata Mangeshkar'], genre: 'Song', moods: ['90s Classic', 'Romantic', 'Love', 'Old Gold'], mood: '90s Classic, Old Gold, Romantic, Love, Bollywood, Shah Rukh Khan, Kumar Sanu', duration: 30, bpm: 88, accent: '#FF3B5C', audioUrl: null },
  { id: 'hindi-sanu-2', categoryId: 'hindi', title: 'Dheere Dheere Se Meri Zindagi', artist: 'Kumar Sanu & Anuradha', tag: '90s Classic · Love', language: 'Hindi', industry: 'Bollywood', actors: ['Salman Khan'], singers: ['Kumar Sanu'], genre: 'Song', moods: ['90s Classic', 'Romantic', 'Love'], mood: '90s Classic, Romantic, Love, Bollywood, Kumar Sanu', duration: 45, bpm: 84, accent: '#FB7185', audioUrl: null },
  { id: 'hindi-udit-1', categoryId: 'hindi', title: 'Pehla Nasha (90s Love)', artist: 'Udit Narayan & Sadhana Sargam', tag: '90s Classic · Aamir Khan', language: 'Hindi', industry: 'Bollywood', actors: ['Aamir Khan'], singers: ['Udit Narayan'], genre: 'Song', moods: ['90s Classic', 'Romantic', 'Love'], mood: '90s Classic, Romantic, Love, Bollywood, Aamir Khan, Udit Narayan', duration: 30, bpm: 82, accent: '#F43F5E', audioUrl: null },
  { id: 'hindi-udit-2', categoryId: 'hindi', title: 'Kuch Kuch Hota Hai', artist: 'Udit Narayan & Alka Yagnik', tag: '90s Classic · SRK', language: 'Hindi', industry: 'Bollywood', actors: ['Shah Rukh Khan'], singers: ['Udit Narayan', 'Alka Yagnik'], genre: 'Song', moods: ['90s Classic', 'Romantic', 'Love', 'Sad'], mood: '90s Classic, Love, Romantic, Sad, Bollywood, Shah Rukh Khan, Udit Narayan, Alka Yagnik', duration: 45, bpm: 86, accent: '#EC4899', audioUrl: null },
  { id: 'hindi-alka-1', categoryId: 'hindi', title: 'Agar Tum Saath Ho', artist: 'Alka Yagnik & Arijit Singh', tag: 'Heartbreak · Ranbir Kapoor', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Alka Yagnik', 'Arijit Singh'], genre: 'Song', moods: ['Sad', 'Heartbreak', 'Romantic'], mood: 'Sad, Heartbreak, Romantic, Bollywood, Ranbir Kapoor, Alka Yagnik, Arijit Singh', duration: 60, bpm: 78, accent: '#F43F5E', audioUrl: null },
  { id: 'hindi-sonu-1', categoryId: 'hindi', title: 'Kal Ho Naa Ho', artist: 'Sonu Nigam', tag: 'Bollywood · Sad SRK', language: 'Hindi', industry: 'Bollywood', actors: ['Shah Rukh Khan'], singers: ['Sonu Nigam'], genre: 'Song', moods: ['Sad', 'Heartbreak', 'Romantic'], mood: 'Sad, Heartbreak, Romantic, Bollywood, Shah Rukh Khan, Sonu Nigam', duration: 30, bpm: 76, accent: '#FF3B5C', audioUrl: null },
  { id: 'hindi-sonu-2', categoryId: 'hindi', title: 'Tumko Dekha To (Salman Classic)', artist: 'Sonu Nigam & Shreya Ghoshal', tag: 'Bollywood · Salman Khan', language: 'Hindi', industry: 'Bollywood', actors: ['Salman Khan'], singers: ['Sonu Nigam', 'Shreya Ghoshal'], genre: 'Song', moods: ['Romantic', 'Love', 'Party'], mood: 'Romantic, Love, Salman Khan, Sonu Nigam, Shreya Ghoshal, Bollywood', duration: 30, bpm: 94, accent: '#EC4899', audioUrl: null },
  { id: 'hindi-shreya-1', categoryId: 'hindi', title: 'Teri Meri (Bodyguard Sad)', artist: 'Rahat Fateh Ali Khan & Shreya Ghoshal', tag: 'Heartbreak · Salman Khan', language: 'Hindi', industry: 'Bollywood', actors: ['Salman Khan'], singers: ['Rahat Fateh Ali Khan', 'Shreya Ghoshal'], genre: 'Song', moods: ['Sad', 'Heartbreak', 'Romantic'], mood: 'Sad, Heartbreak, Salman Khan, Rahat Fateh Ali Khan, Shreya Ghoshal, Bollywood', duration: 45, bpm: 80, accent: '#F43F5E', audioUrl: null },
  { id: 'hindi-ajay-1', categoryId: 'hindi', title: 'Pehle Pyaar Ka Pehla Gham', artist: 'Kumar Sanu & Alka Yagnik', tag: '90s Classic · Ajay Devgn', language: 'Hindi', industry: 'Bollywood', actors: ['Ajay Devgn'], singers: ['Kumar Sanu', 'Alka Yagnik'], genre: 'Song', moods: ['90s Classic', 'Sad', 'Romantic'], mood: '90s Classic, Sad, Romantic, Ajay Devgn, Bollywood', duration: 30, bpm: 82, accent: '#FF3B5C', audioUrl: null },
  { id: 'hindi-akshay-1', categoryId: 'hindi', title: 'Chura Ke Dil Mera', artist: 'Kumar Sanu & Alka Yagnik', tag: '90s Classic · Akshay Kumar', language: 'Hindi', industry: 'Bollywood', actors: ['Akshay Kumar'], singers: ['Kumar Sanu', 'Alka Yagnik'], genre: 'Remix', moods: ['90s Classic', 'Romantic', 'Party'], mood: '90s Classic, Romantic, Party, Akshay Kumar, Bollywood', duration: 15, bpm: 108, accent: '#EC4899', audioUrl: null },
  { id: 'hindi-arijit-1', categoryId: 'hindi', title: 'Channa Mereya (Sad Mix)', artist: 'Arijit Singh', tag: 'Heartbreak · Ranbir Kapoor', language: 'Hindi', industry: 'Bollywood', actors: ['Ranbir Kapoor'], singers: ['Arijit Singh'], genre: 'Song', moods: ['Sad', 'Heartbreak', 'Trending'], mood: 'Bollywood, Sad, Heartbreak, Romantic, Trending, Ranbir Kapoor, Arijit Singh', duration: 30, bpm: 82, accent: '#F43F5E', audioUrl: null },
  { id: 'hindi-inst-1', categoryId: 'hindi', title: 'Mohabbatein Violin Theme', artist: 'Bollywood Instrumental Studio', tag: 'Instrumental · SRK Love', language: 'Hindi', industry: 'Bollywood', actors: ['Shah Rukh Khan'], singers: ['Instrumental'], genre: 'Instrumental', moods: ['Romantic', 'Love', 'Sad', 'Old Gold'], mood: 'Instrumental, Violin, Love, Romantic, Shah Rukh Khan, Bollywood', duration: 45, bpm: 74, accent: '#8B5CF6', audioUrl: null },

  // Bhojpuri (Pawan Singh, Khesari Lal Yadav, Nirahua)
  { id: 'bhojpuri-1', categoryId: 'bhojpuri', title: 'Lollipop Lagelu (DJ Remix)', artist: 'Pawan Singh', tag: 'Bhojpuri · Party Remix', language: 'Bhojpuri', industry: 'Bhojpuri', actors: ['Pawan Singh'], singers: ['Pawan Singh'], genre: 'Remix', moods: ['Trending', 'Party'], mood: 'Bhojpuri, Trending, DJ, Party, Remix, Pawan Singh', duration: 30, bpm: 124, accent: '#F97316', audioUrl: null },
  { id: 'bhojpuri-2', categoryId: 'bhojpuri', title: 'Chhalakata Hamro Jawaniya', artist: 'Pawan Singh', tag: 'Bhojpuri · Romantic', language: 'Bhojpuri', industry: 'Bhojpuri', actors: ['Pawan Singh'], singers: ['Pawan Singh'], genre: 'Song', moods: ['Romantic', 'Love', 'Trending'], mood: 'Bhojpuri, Romantic, Love, Trending, Pawan Singh', duration: 45, bpm: 112, accent: '#FB923C', audioUrl: null },
  { id: 'bhojpuri-3', categoryId: 'bhojpuri', title: 'Patna DJ Dhamaka', artist: 'Khesari Lal Yadav', tag: 'Bhojpuri · Party Remix', language: 'Bhojpuri', industry: 'Bhojpuri', actors: ['Khesari Lal Yadav'], singers: ['Khesari Lal Yadav'], genre: 'Remix', moods: ['Latest', 'Party', 'Trending'], mood: 'Bhojpuri, Latest, New, DJ, Party, Khesari Lal Yadav', duration: 15, bpm: 126, accent: '#EA580C', audioUrl: null },
  { id: 'bhojpuri-4', categoryId: 'bhojpuri', title: 'Nirahua Hindustani Love', artist: 'Nirahua & Kalpana', tag: 'Bhojpuri · Nirahua', language: 'Bhojpuri', industry: 'Bhojpuri', actors: ['Nirahua'], singers: ['Nirahua'], genre: 'Song', moods: ['Romantic', 'Love', 'Trending'], mood: 'Bhojpuri, Nirahua, Romantic, Love, Song', duration: 30, bpm: 102, accent: '#F97316', audioUrl: null },
  { id: 'bhojpuri-5', categoryId: 'bhojpuri', title: 'Bewafa Sanam (Bhojpuri Sad)', artist: 'Khesari Lal Yadav', tag: 'Bhojpuri · Sad', language: 'Bhojpuri', industry: 'Bhojpuri', actors: ['Khesari Lal Yadav'], singers: ['Khesari Lal Yadav'], genre: 'Song', moods: ['Sad', 'Heartbreak'], mood: 'Bhojpuri, Sad, Heartbreak, Khesari Lal Yadav', duration: 60, bpm: 84, accent: '#EA580C', audioUrl: null },

  // Urdu / Qawwali & Ghazals (Nusrat Fateh Ali Khan, Rahat Fateh Ali Khan, Jagjit Singh, Ghulam Ali)
  { id: 'qawwali-1', categoryId: 'qawwali', title: 'Mere Rashke Qamar', artist: 'Nusrat Fateh Ali Khan', tag: 'Qawwali · Sufi Classic', language: 'Urdu', industry: 'Sufi/Islamic', actors: ['Ajay Devgn'], singers: ['Nusrat Fateh Ali Khan', 'Rahat Fateh Ali Khan'], genre: 'Qawwali', moods: ['Trending', 'Romantic', 'Old Gold'], mood: 'Qawwali, Urdu, Sufi, Classic, Trending, Nusrat Fateh Ali Khan', duration: 30, bpm: 92, accent: '#F59E0B', audioUrl: null },
  { id: 'qawwali-2', categoryId: 'qawwali', title: 'Afreen Afreen (Mehfil)', artist: 'Nusrat Fateh Ali Khan', tag: 'Qawwali · Romantic', language: 'Urdu', industry: 'Sufi/Islamic', singers: ['Nusrat Fateh Ali Khan', 'Rahat Fateh Ali Khan'], genre: 'Qawwali', moods: ['Romantic', 'Love', 'Old Gold'], mood: 'Qawwali, Urdu, Sufi, Romantic, Love, Nusrat Fateh Ali Khan', duration: 45, bpm: 88, accent: '#F59E0B', audioUrl: null },
  { id: 'qawwali-3', categoryId: 'qawwali', title: 'O Re Piya (Sufi Heartbreak)', artist: 'Rahat Fateh Ali Khan', tag: 'Sufi · Heartbreak', language: 'Urdu', industry: 'Sufi/Islamic', singers: ['Rahat Fateh Ali Khan'], genre: 'Qawwali', moods: ['Sad', 'Heartbreak', 'Romantic'], mood: 'Sufi, Urdu, Sad, Heartbreak, Rahat Fateh Ali Khan', duration: 30, bpm: 84, accent: '#FBBF24', audioUrl: null },
  { id: 'ghazal-1', categoryId: 'qawwali', title: 'Hothon Se Chhu Lo Tum', artist: 'Jagjit Singh', tag: 'Ghazal · Old Gold', language: 'Hindi', industry: 'Bollywood', singers: ['Jagjit Singh'], genre: 'Ghazal', moods: ['Old Gold', 'Romantic', 'Love', 'Sad'], mood: 'Ghazal, Jagjit Singh, Old Gold, Romantic, Love, Sad', duration: 60, bpm: 74, accent: '#D97706', audioUrl: null },
  { id: 'ghazal-2', categoryId: 'qawwali', title: 'Chithi Na Koi Sandesh', artist: 'Jagjit Singh', tag: 'Ghazal · Sad Heartbreak', language: 'Hindi', industry: 'Bollywood', actors: ['Akshay Kumar'], singers: ['Jagjit Singh'], genre: 'Ghazal', moods: ['Sad', 'Heartbreak', '90s Classic'], mood: 'Ghazal, Jagjit Singh, Sad, Heartbreak, 90s Classic', duration: 45, bpm: 72, accent: '#F59E0B', audioUrl: null },
  { id: 'ghazal-3', categoryId: 'qawwali', title: 'Chupke Chupke Raat Din', artist: 'Ghulam Ali', tag: 'Ghazal · Urdu Classic', language: 'Urdu', industry: 'Sufi/Islamic', singers: ['Ghulam Ali'], genre: 'Ghazal', moods: ['Old Gold', 'Romantic', 'Sad'], mood: 'Ghazal, Ghulam Ali, Urdu, Old Gold, Sad, Romantic', duration: 30, bpm: 76, accent: '#D97706', audioUrl: null },
  { id: 'qawwali-4', categoryId: 'qawwali', title: 'Kun Faya Kun (Sufi)', artist: 'A.R. Rahman & Javed Ali', tag: 'Sufi · Ranbir Kapoor', language: 'Urdu', industry: 'Sufi/Islamic', actors: ['Ranbir Kapoor'], singers: ['A.R. Rahman', 'Javed Ali'], genre: 'Qawwali', moods: ['Devotional', 'Trending'], mood: 'Qawwali, Sufi, Bollywood, Trending, Devotional, Ranbir Kapoor', duration: 30, bpm: 84, accent: '#FBBF24', audioUrl: null },

  // Naat (Owais Raza Qadri, Junaid Jamshed)
  { id: 'naat-1', categoryId: 'naat', title: 'Mustafa Jaan-e-Rehmat', artist: 'Owais Raza Qadri', tag: 'Naat · Devotional', language: 'Naat', industry: 'Sufi/Islamic', singers: ['Owais Raza Qadri'], genre: 'Naat', moods: ['Devotional', 'Trending'], mood: 'Naat, Islamic, Devotional, Soulful, Trending, Urdu, Owais Raza Qadri', duration: 30, bpm: 72, accent: '#10B981', audioUrl: null },
  { id: 'naat-2', categoryId: 'naat', title: 'Ya Nabi Salam Alaika', artist: 'Owais Raza Qadri', tag: 'Naat · Peaceful', language: 'Naat', industry: 'Sufi/Islamic', singers: ['Owais Raza Qadri'], genre: 'Naat', moods: ['Devotional', 'Old Gold'], mood: 'Naat, Islamic, Devotional, Soulful, Classic, Owais Raza Qadri', duration: 60, bpm: 70, accent: '#14B8A6', audioUrl: null },
  { id: 'naat-3', categoryId: 'naat', title: 'Ilahi Teri Chokhat Par', artist: 'Junaid Jamshed', tag: 'Naat · Hamd Devotional', language: 'Naat', industry: 'Sufi/Islamic', singers: ['Junaid Jamshed'], genre: 'Naat', moods: ['Devotional', 'Latest'], mood: 'Naat, Hamd, Islamic, Devotional, Junaid Jamshed', duration: 45, bpm: 76, accent: '#059669', audioUrl: null },
  { id: 'naat-4', categoryId: 'naat', title: 'Hasbi Rabbi Jallallah', artist: 'Junaid Jamshed', tag: 'Hamd · Islamic', language: 'Naat', industry: 'Sufi/Islamic', singers: ['Junaid Jamshed'], genre: 'Naat', moods: ['Devotional', 'Trending'], mood: 'Naat, Islamic, Devotional, Peaceful, Trending, Junaid Jamshed', duration: 15, bpm: 74, accent: '#2DD4BF', audioUrl: null },

  // Punjabi (Diljit Dosanjh)
  { id: 'punjabi-1', categoryId: 'punjabi', title: 'Born to Shine', artist: 'Diljit Dosanjh', tag: 'Punjabi · Party', language: 'Punjabi', industry: 'Punjabi', actors: ['Diljit Dosanjh'], singers: ['Diljit Dosanjh'], genre: 'Song', moods: ['Trending', 'Party'], mood: 'Punjabi, Trending, Hip-Hop, Bhangra, Party, Diljit Dosanjh', duration: 30, bpm: 104, accent: '#06B6D4', audioUrl: null },
  { id: 'punjabi-2', categoryId: 'punjabi', title: '295 (Punjabi Anthem)', artist: 'Sidhu Moose Wala', tag: 'Punjabi · Trending', language: 'Punjabi', industry: 'Punjabi', singers: ['Sidhu Moose Wala'], genre: 'Song', moods: ['Trending', 'Sad'], mood: 'Punjabi, Trending, Attitude, Sad', duration: 45, bpm: 96, accent: '#22D3EE', audioUrl: null },
  { id: 'punjabi-3', categoryId: 'punjabi', title: 'Excuses (Viral Reel)', artist: 'AP Dhillon', tag: 'Punjabi · Heartbreak', language: 'Punjabi', industry: 'Punjabi', singers: ['AP Dhillon'], genre: 'Song', moods: ['Sad', 'Heartbreak', 'Romantic', 'Trending'], mood: 'Punjabi, Sad, Heartbreak, Romantic, Trending', duration: 30, bpm: 98, accent: '#0891B2', audioUrl: null },
  { id: 'punjabi-4', categoryId: 'punjabi', title: 'Bhangra Tumbi Drop', artist: 'Diljit Dosanjh', tag: 'Punjabi · Bhangra Remix', language: 'Punjabi', industry: 'Punjabi', actors: ['Diljit Dosanjh'], singers: ['Diljit Dosanjh'], genre: 'Remix', moods: ['Party', 'Latest'], mood: 'Punjabi, Party, Latest, Bhangra, Remix, Diljit Dosanjh', duration: 15, bpm: 118, accent: '#06B6D4', audioUrl: null },

  // English (Hollywood)
  { id: 'english-1', categoryId: 'english', title: 'Midnight Neon Pop', artist: 'Echo Skyline', tag: 'Hollywood · Pop', language: 'English', industry: 'Hollywood', singers: ['Echo Skyline'], genre: 'Song', moods: ['Trending', 'Party'], mood: 'English, Hollywood, Pop, Travel', duration: 30, bpm: 112, accent: '#3B82F6', audioUrl: null },
  { id: 'english-2', categoryId: 'english', title: 'Coffee & Rain Lo-Fi', artist: 'Slow Tape', tag: 'Hollywood · Instrumental', language: 'English', industry: 'Hollywood', singers: ['Slow Tape'], genre: 'Instrumental', moods: ['Sad', 'Romantic'], mood: 'English, Hollywood, Lofi, Chill, Instrumental', duration: 45, bpm: 80, accent: '#60A5FA', audioUrl: null },
  { id: 'english-3', categoryId: 'english', title: 'Horizon Coastal Synth', artist: 'Travel Reels', tag: 'Hollywood · Latest', language: 'English', industry: 'Hollywood', singers: ['Travel Reels'], genre: 'Instrumental', moods: ['Latest', 'Trending'], mood: 'English, Hollywood, Cinematic, Vlog', duration: 60, bpm: 100, accent: '#2563EB', audioUrl: null },
  { id: 'english-4', categoryId: 'english', title: 'Golden Coast Indie', artist: 'Brightside', tag: 'Hollywood · Love', language: 'English', industry: 'Hollywood', singers: ['Brightside'], genre: 'Song', moods: ['Romantic', 'Love'], mood: 'English, Hollywood, Acoustic, Happy, Love', duration: 15, bpm: 94, accent: '#3B82F6', audioUrl: null },

  // Dialogue & Shayari
  { id: 'dialogue-1', categoryId: 'dialogue', title: 'Waqt Badalta Hai (SRK Vibe)', artist: 'Bollywood Royal Voice', tag: 'Dialogue · Trending', language: 'Hindi', industry: 'Bollywood', actors: ['Shah Rukh Khan'], singers: ['Bollywood Royal Voice'], genre: 'Dialogue', moods: ['Trending', 'Heartbreak'], mood: 'Dialogue, Attitude, Trending, Hindi, Bollywood, Shah Rukh Khan', duration: 15, bpm: 90, accent: '#A855F7', audioUrl: null },
  { id: 'dialogue-2', categoryId: 'dialogue', title: 'Khamoshi Ki Aawaz', artist: 'Urdu Shayari Studio', tag: 'Dialogue · Sad Shayari', language: 'Urdu', industry: 'Sufi/Islamic', singers: ['Urdu Shayari Studio'], genre: 'Dialogue', moods: ['Sad', 'Heartbreak'], mood: 'Dialogue, Shayari, Sad, Heartbreak, Urdu', duration: 30, bpm: 78, accent: '#A855F7', audioUrl: null },
  { id: 'dialogue-3', categoryId: 'dialogue', title: 'Zid Aur Junoon (Ajay Devgn Style)', artist: 'Hustle Hindi', tag: 'Dialogue · Attitude', language: 'Hindi', industry: 'Bollywood', actors: ['Ajay Devgn'], singers: ['Hustle Hindi'], genre: 'Dialogue', moods: ['Latest', 'Trending'], mood: 'Dialogue, Attitude, Latest, Hindi, Ajay Devgn', duration: 34, bpm: 95, accent: '#7C3AED', audioUrl: null },
  { id: 'dialogue-4', categoryId: 'dialogue', title: 'Sher Ki Dhaad (Salman Dialogue)', artist: 'Alpha Vocals', tag: 'Dialogue · Party', language: 'Hindi', industry: 'Bollywood', actors: ['Salman Khan'], singers: ['Alpha Vocals'], genre: 'Dialogue', moods: ['Trending', 'Party'], mood: 'Dialogue, Attitude, Trending, Hindi, Salman Khan', duration: 45, bpm: 100, accent: '#8B5CF6', audioUrl: null },
];

export const BUILTIN_TRACKS: AudioTrack[] = MUSIC_STORE_TRACKS.slice(0, 4);

export interface StickerItem {
  emoji: string;
  label: string;
  category: Exclude<StickerCategoryId, 'all'>;
  effect3d?: StickerEffect3dId;
}

export const STICKER_3D_PACKS: { id: StickerEffect3dId; badge: string; accent: string }[] = [
  { id: 'gloss', badge: '3D', accent: '#89B4FA' },
  { id: 'pop', badge: 'POP', accent: '#F472B6' },
  { id: 'neon', badge: 'NEON', accent: '#EC4899' },
  { id: 'gold', badge: 'GOLD', accent: '#F59E0B' },
  { id: 'holo', badge: 'HOLO', accent: '#22D3EE' },
  { id: 'retro', badge: 'TILT', accent: '#A855F7' },
];

export const STICKER_CATEGORIES: { id: StickerCategoryId; label: string }[] = [
  { id: 'all', label: 'All (∞)' },
  { id: 'laughing', label: '😂 Laughing' },
  { id: 'sad', label: '😭 Sad' },
  { id: 'meme', label: '💀 Meme' },
  { id: 'trending', label: '🔥 Trending' },
  { id: 'love', label: '❤️ Love & Hearts' },
  { id: 'desi', label: '🪔 Desi & Festive' },
  { id: 'funny', label: '🤪 Funny & Reactions' },
  { id: 'badges', label: '🔔 Social Badges' },
  { id: 'arrows', label: '⬆️ Arrows & Shapes' },
  { id: 'nature', label: '🌸 Nature & Sparkles' },
];

export const STICKER_LIBRARY: StickerItem[] = [
  // Laughing 3D (24)
  { emoji: '😂', label: 'laughing haha lol funny hasi joy tears', category: 'laughing', effect3d: 'gloss' },
  { emoji: '🤣', label: 'laughing rofl lotpot meme haha hilarious', category: 'laughing', effect3d: 'pop' },
  { emoji: '😹', label: 'laughing cat billi meme funny haha', category: 'laughing', effect3d: 'neon' },
  { emoji: '😆', label: 'laughing xd grin squint happy mast', category: 'laughing', effect3d: 'gold' },
  { emoji: '😅', label: 'laughing sweat nervous haha relief', category: 'laughing', effect3d: 'gloss' },
  { emoji: '😄', label: 'laughing smile khush happy cheerful', category: 'laughing', effect3d: 'pop' },
  { emoji: '😁', label: 'laughing big grin teeth smile khush', category: 'laughing', effect3d: 'holo' },
  { emoji: '😃', label: 'laughing bright happy excited', category: 'laughing', effect3d: 'gloss' },
  { emoji: '😀', label: 'laughing smile cheerful happy', category: 'laughing', effect3d: 'retro' },
  { emoji: '🤭', label: 'giggle chupke hasi oops cute laugh', category: 'laughing', effect3d: 'pop' },
  { emoji: '🫢', label: 'gasp giggle omg laugh cute', category: 'laughing', effect3d: 'neon' },
  { emoji: '😜', label: 'wink tongue masti mazak naughty laugh', category: 'laughing', effect3d: 'gold' },
  { emoji: '😝', label: 'squint tongue tease funny laugh', category: 'laughing', effect3d: 'retro' },
  { emoji: '🤪', label: 'zany pagal crazy goofy masti laugh', category: 'laughing', effect3d: 'neon' },
  { emoji: '🥳', label: 'party celebrate birthday laugh masti', category: 'laughing', effect3d: 'gold' },
  { emoji: '🤩', label: 'star eyes excited wow mast laugh', category: 'laughing', effect3d: 'holo' },
  { emoji: '🙃', label: 'upside down sarcasm funny laugh', category: 'laughing', effect3d: 'retro' },
  { emoji: '😉', label: 'wink aakh marna playful laugh', category: 'laughing', effect3d: 'pop' },
  { emoji: '😋', label: 'yummy tasty mast playful smile', category: 'laughing', effect3d: 'gloss' },
  { emoji: '😛', label: 'tongue playful mazak laugh', category: 'laughing', effect3d: 'pop' },
  { emoji: '🤓', label: 'nerd chashma funny geek laugh', category: 'laughing', effect3d: 'holo' },
  { emoji: '🤠', label: 'cowboy hero yeehaw laugh', category: 'laughing', effect3d: 'gold' },
  { emoji: '😺', label: 'happy cat billi cute laugh', category: 'laughing', effect3d: 'gloss' },
  { emoji: '😸', label: 'grinning cat hasi billi laugh', category: 'laughing', effect3d: 'neon' },

  // Sad & Emotional 3D (24)
  { emoji: '😭', label: 'sad crying rona aansu emotional heartbreak', category: 'sad', effect3d: 'gloss' },
  { emoji: '😢', label: 'sad tear aansu dukhi cry emotional', category: 'sad', effect3d: 'pop' },
  { emoji: '🥺', label: 'sad puppy eyes please emotional cute', category: 'sad', effect3d: 'neon' },
  { emoji: '💔', label: 'sad broken heart tuta dil judai dard', category: 'sad', effect3d: 'neon' },
  { emoji: '😞', label: 'sad disappointed udas dukhi low', category: 'sad', effect3d: 'gloss' },
  { emoji: '😔', label: 'sad pensive udas khamosh shayari', category: 'sad', effect3d: 'retro' },
  { emoji: '😟', label: 'sad worried chinta pareshan', category: 'sad', effect3d: 'gloss' },
  { emoji: '😕', label: 'sad confused udas upset', category: 'sad', effect3d: 'retro' },
  { emoji: '🙁', label: 'sad frown dukhi mouth', category: 'sad', effect3d: 'gloss' },
  { emoji: '☹️', label: 'sad big frown dukhi upset', category: 'sad', effect3d: 'pop' },
  { emoji: '😣', label: 'sad struggle dard pain emotional', category: 'sad', effect3d: 'gloss' },
  { emoji: '😖', label: 'sad frustrated dukh pain', category: 'sad', effect3d: 'retro' },
  { emoji: '😫', label: 'sad tired thaka haara emotional', category: 'sad', effect3d: 'pop' },
  { emoji: '😩', label: 'sad weary rona dukhi', category: 'sad', effect3d: 'gloss' },
  { emoji: '😿', label: 'sad crying cat billi tear', category: 'sad', effect3d: 'holo' },
  { emoji: '🥹', label: 'sad holding tears bhavuk emotional', category: 'sad', effect3d: 'gold' },
  { emoji: '❤️‍🩹', label: 'sad mending heart dil tuta heal dard', category: 'sad', effect3d: 'pop' },
  { emoji: '🥀', label: 'sad wilted rose murjhaya phool shayari', category: 'sad', effect3d: 'neon' },
  { emoji: '💧', label: 'sad teardrop aansu boond', category: 'sad', effect3d: 'holo' },
  { emoji: '🌧️', label: 'sad rain barish lonely mood', category: 'sad', effect3d: 'holo' },
  { emoji: '🫂', label: 'sad hug gale lagna console yaar', category: 'sad', effect3d: 'gold' },
  { emoji: '😶‍🌫️', label: 'sad lost fog tanha khamosh', category: 'sad', effect3d: 'holo' },
  { emoji: '😮‍💨', label: 'sad sigh aah thakan relief', category: 'sad', effect3d: 'retro' },
  { emoji: '🫥', label: 'sad invisible gayab empty', category: 'sad', effect3d: 'retro' },

  // Meme & Viral 3D (24)
  { emoji: '💀', label: 'meme dead skull khatam lol bro', category: 'meme', effect3d: 'neon' },
  { emoji: '🤡', label: 'meme clown joker popat funny', category: 'meme', effect3d: 'pop' },
  { emoji: '😎', label: 'meme cool swag sunglasses attitude boss', category: 'meme', effect3d: 'gold' },
  { emoji: '🫠', label: 'meme melting awkward pighal lol', category: 'meme', effect3d: 'holo' },
  { emoji: '🗿', label: 'meme moai sigma chad stone statue', category: 'meme', effect3d: 'retro' },
  { emoji: '🧢', label: 'meme cap jhooth no cap street', category: 'meme', effect3d: 'neon' },
  { emoji: '👀', label: 'meme eyes sus dekhna look', category: 'meme', effect3d: 'pop' },
  { emoji: '🤨', label: 'meme rock eyebrow sus doubt', category: 'meme', effect3d: 'retro' },
  { emoji: '😏', label: 'meme smirk attitude clever', category: 'meme', effect3d: 'gold' },
  { emoji: '🫡', label: 'meme salute respect boss yes sir', category: 'meme', effect3d: 'pop' },
  { emoji: '🤌', label: 'meme chef kiss mast kya baat', category: 'meme', effect3d: 'gold' },
  { emoji: '💅', label: 'meme slay sass attitude queen', category: 'meme', effect3d: 'neon' },
  { emoji: '🐸', label: 'meme kermit frog tea funny', category: 'meme', effect3d: 'holo' },
  { emoji: '🐒', label: 'meme monkey bandar funny', category: 'meme', effect3d: 'retro' },
  { emoji: '🙈', label: 'meme see no evil oops shy', category: 'meme', effect3d: 'pop' },
  { emoji: '🙉', label: 'meme hear no evil funny', category: 'meme', effect3d: 'gloss' },
  { emoji: '🙊', label: 'meme speak no evil chup', category: 'meme', effect3d: 'gloss' },
  { emoji: '🤦', label: 'meme facepalm arey yaar oh no', category: 'meme', effect3d: 'retro' },
  { emoji: '🤷', label: 'meme shrug pata nahi dunno', category: 'meme', effect3d: 'gloss' },
  { emoji: '🍿', label: 'meme popcorn drama watching tea', category: 'meme', effect3d: 'gold' },
  { emoji: '☝️', label: 'meme actually nerd point', category: 'meme', effect3d: 'pop' },
  { emoji: '🤯', label: 'meme mind blown dimag kharab', category: 'meme', effect3d: 'neon' },
  { emoji: '😱', label: 'meme shocked omg baap re', category: 'meme', effect3d: 'pop' },
  { emoji: '💩', label: 'meme poop funny bakwas prank', category: 'meme', effect3d: 'retro' },

  // Trending (46)
  { emoji: '🔥', label: 'fire aag hot trending viral mast', category: 'trending' },
  { emoji: '✨', label: 'sparkles chamak sitara magic glow shine', category: 'trending' },
  { emoji: '💯', label: '100 percent top score full power', category: 'trending' },
  { emoji: '🚀', label: 'rocket launch viral boost tezi', category: 'trending' },
  { emoji: '⚡', label: 'lightning bijli bolt energy power', category: 'trending' },
  { emoji: '👑', label: 'crown taj king raja queen rani royal', category: 'trending' },
  { emoji: '🎬', label: 'clapperboard reel video cinema action', category: 'trending' },
  { emoji: '📸', label: 'camera flash photo click pic', category: 'trending' },
  { emoji: '🎧', label: 'headphones music gana song beat audio', category: 'trending' },
  { emoji: '🪩', label: 'disco ball party night club dance', category: 'trending' },
  { emoji: '🌟', label: 'star sitara tara shine glow viral', category: 'trending' },
  { emoji: '💥', label: 'boom dhamaka burst hit impact', category: 'trending' },
  { emoji: '🫶', label: 'heart hands dil pyar love care', category: 'trending' },
  { emoji: '🤳', label: 'selfie phone vlog reel creator', category: 'trending' },
  { emoji: '🎥', label: 'movie camera video shoot vlog', category: 'trending' },
  { emoji: '🧿', label: 'nazar evil eye suraksha kala tika', category: 'trending' },
  { emoji: '💫', label: 'dizzy sparkle sitara orbit chamak', category: 'trending' },
  { emoji: '🎙️', label: 'mic podcast voice dialogue shayari', category: 'trending' },
  { emoji: '🎶', label: 'music notes gana sangeet tune song', category: 'trending' },
  { emoji: '🎵', label: 'music note dhun beat gana song', category: 'trending' },
  { emoji: '🕶️', label: 'cool shades chashma swag attitude hero', category: 'trending' },
  { emoji: '😎', label: 'cool swag attitude mast hero sunglasses', category: 'trending' },
  { emoji: '🥂', label: 'cheers toast jashn party celebration', category: 'trending' },
  { emoji: '🎉', label: 'party popper confetti jashn mubarak', category: 'trending' },
  { emoji: '💎', label: 'diamond heera gem luxury royal', category: 'trending' },
  { emoji: '🛸', label: 'ufo alien trending space sci-fi', category: 'trending' },
  { emoji: '🏆', label: 'trophy winner jeet champion award', category: 'trending' },
  { emoji: '✈️', label: 'airplane safar trip travel flight', category: 'trending' },
  { emoji: '🚗', label: 'car gadi drive road trip attitude', category: 'trending' },
  { emoji: '🏍️', label: 'motorcycle bike rider race dhoom', category: 'trending' },
  { emoji: '⌚', label: 'watch ghadi time luxury style', category: 'trending' },
  { emoji: '👟', label: 'sneaker shoes fashion style drip', category: 'trending' },
  { emoji: '🧢', label: 'cap topi street fashion cool', category: 'trending' },
  { emoji: '💰', label: 'money paisa cash rich wealth', category: 'trending' },
  { emoji: '💵', label: 'dollar cash note paisa', category: 'trending' },
  { emoji: '🪩', label: 'mirror ball dj party club', category: 'trending' },
  { emoji: '🎮', label: 'gaming controller pubg bgmi game', category: 'trending' },
  { emoji: '🎭', label: 'drama acting theatre natak', category: 'trending' },
  { emoji: '📢', label: 'megaphone announce viral shoutout', category: 'trending' },
  { emoji: '🔴', label: 'live recording red dot stream', category: 'trending' },
  { emoji: '📲', label: 'share phone mobile viral forward', category: 'trending' },
  { emoji: '💬', label: 'comment chat baat message bubble', category: 'trending' },
  { emoji: '🔔', label: 'bell subscribe ghanti notification alert', category: 'trending' },
  { emoji: '🦁', label: 'lion sher attitude king roar', category: 'trending' },
  { emoji: '🦅', label: 'eagle baaz freedom high fly', category: 'trending' },
  { emoji: '👑', label: 'gold crown shahi taj maharaja', category: 'trending' },

  // Love & Hearts (46)
  { emoji: '❤️', label: 'red heart dil pyar ishq love mohabbat', category: 'love' },
  { emoji: '🩷', label: 'pink heart gulabi dil cute pyar', category: 'love' },
  { emoji: '💖', label: 'sparkling heart chamakta dil love', category: 'love' },
  { emoji: '💘', label: 'cupid arrow heart dil teer pyar', category: 'love' },
  { emoji: '💝', label: 'gift heart tohfa dil ribbon', category: 'love' },
  { emoji: '💓', label: 'beating heart dhadkan dil pulse', category: 'love' },
  { emoji: '💗', label: 'growing heart dil pyar mohabbat', category: 'love' },
  { emoji: '💞', label: 'revolving hearts do dil love', category: 'love' },
  { emoji: '💕', label: 'two hearts double love pyar', category: 'love' },
  { emoji: '❤️‍🔥', label: 'heart on fire aag dil junoon ishq', category: 'love' },
  { emoji: '❤️‍🩹', label: 'mending heart dil tuta heal', category: 'love' },
  { emoji: '💔', label: 'broken heart tuta dil sad judai dard', category: 'love' },
  { emoji: '🤍', label: 'white heart saaf dil pure peace', category: 'love' },
  { emoji: '🖤', label: 'black heart kala dil dark attitude', category: 'love' },
  { emoji: '💜', label: 'purple heart dil bts love', category: 'love' },
  { emoji: '🧡', label: 'orange heart bhagwa dil warm', category: 'love' },
  { emoji: '💛', label: 'yellow heart peela dil dosti friendship', category: 'love' },
  { emoji: '💚', label: 'green heart hara dil nature', category: 'love' },
  { emoji: '💙', label: 'blue heart neela dil trust', category: 'love' },
  { emoji: '🩵', label: 'light blue sky heart dil', category: 'love' },
  { emoji: '🤎', label: 'brown heart chocolate dil', category: 'love' },
  { emoji: '🩶', label: 'grey silver heart dil', category: 'love' },
  { emoji: '❣️', label: 'heart exclamation dil khas', category: 'love' },
  { emoji: '💟', label: 'heart decoration badge pyar', category: 'love' },
  { emoji: '♥️', label: 'card heart suit dil', category: 'love' },
  { emoji: '💋', label: 'kiss lips chummi pyaar', category: 'love' },
  { emoji: '😘', label: 'blowing kiss pappi pyar love', category: 'love' },
  { emoji: '🥰', label: 'smiling hearts pyara cute love', category: 'love' },
  { emoji: '😍', label: 'heart eyes deewana fida love', category: 'love' },
  { emoji: '🤩', label: 'star eyes mast fan wow', category: 'love' },
  { emoji: '🤗', label: 'hug gale milna jadoo ki jhappi', category: 'love' },
  { emoji: '🫂', label: 'people hugging gale lagna dost yaar', category: 'love' },
  { emoji: '💏', label: 'couple kiss pyar jodi', category: 'love' },
  { emoji: '💑', label: 'couple heart jodi love', category: 'love' },
  { emoji: '👩‍❤️‍👨', label: 'boy girl couple love jodi', category: 'love' },
  { emoji: '🤝', label: 'handshake dosti saath promise', category: 'love' },
  { emoji: '🤞', label: 'fingers crossed dua luck umeed', category: 'love' },
  { emoji: '🌹', label: 'rose gulab phool flower romantic', category: 'love' },
  { emoji: '🥀', label: 'wilted rose udas phool sad shayari', category: 'love' },
  { emoji: '💐', label: 'bouquet guldasta flowers gift', category: 'love' },
  { emoji: '💌', label: 'love letter khat pyar chitthi', category: 'love' },
  { emoji: '💍', label: 'ring anguthi shadi sagai wedding', category: 'love' },
  { emoji: '🧸', label: 'teddy bear bhalu cute gift', category: 'love' },
  { emoji: '🍫', label: 'chocolate meetha sweet gift', category: 'love' },
  { emoji: '🎀', label: 'ribbon bow cute pyari', category: 'love' },
  { emoji: '🕊️', label: 'dove kabootar peace shanti love', category: 'love' },

  // Desi & Festive (46)
  { emoji: '🇮🇳', label: 'india flag tiranga bharat desh hindustan', category: 'desi' },
  { emoji: '🙏', label: 'namaste pranam dua greeting shukriya', category: 'desi' },
  { emoji: '🪔', label: 'diya lamp diwali deepawali festive roshni', category: 'desi' },
  { emoji: '🌙', label: 'crescent moon eid chand mubarak ramzan', category: 'desi' },
  { emoji: '🕌', label: 'mosque masjid eid mubarak jumma ramzan', category: 'desi' },
  { emoji: '🤲', label: 'dua prayer eid mubarak aameen', category: 'desi' },
  { emoji: '☪️', label: 'star crescent eid islam mubarak', category: 'desi' },
  { emoji: '🕉️', label: 'om hindu puja bhakti shiva', category: 'desi' },
  { emoji: '🛕', label: 'temple mandir darshan bhakti heritage', category: 'desi' },
  { emoji: '🪷', label: 'lotus kamal phool flower puja', category: 'desi' },
  { emoji: '🦚', label: 'peacock mor bird krishna national', category: 'desi' },
  { emoji: '🎆', label: 'fireworks patakhe diwali aatishbazi sky', category: 'desi' },
  { emoji: '🎇', label: 'sparkler fuljhadi diwali festive', category: 'desi' },
  { emoji: '🧨', label: 'firecracker patakha diwali dhamaka', category: 'desi' },
  { emoji: '🏮', label: 'lantern kandil diwali festival light', category: 'desi' },
  { emoji: '🎨', label: 'holi rang palette color festival', category: 'desi' },
  { emoji: '💦', label: 'water splash holi pichkari', category: 'desi' },
  { emoji: '🔫', label: 'pichkari water gun holi masti', category: 'desi' },
  { emoji: '🥁', label: 'dhol drum bhangra shadi baraat', category: 'desi' },
  { emoji: '🪕', label: 'sitar folk music veena raga', category: 'desi' },
  { emoji: '💃', label: 'dancer bollywood sangeet garba mehndi', category: 'desi' },
  { emoji: '🕺', label: 'dance nachna bollywood party bhangra', category: 'desi' },
  { emoji: '👰', label: 'bride dulhan shadi wedding lehnga', category: 'desi' },
  { emoji: '🤵', label: 'groom dulha shadi sherwani wedding', category: 'desi' },
  { emoji: '🛺', label: 'auto rickshaw desi street mumbai', category: 'desi' },
  { emoji: '🛵', label: 'scooter scooty ride goa college', category: 'desi' },
  { emoji: '🚂', label: 'train rail safar indian railways', category: 'desi' },
  { emoji: '☕', label: 'chai masala tea cutting kullad', category: 'desi' },
  { emoji: '🏏', label: 'cricket bat ball ipl match sixer', category: 'desi' },
  { emoji: '🌺', label: 'hibiscus gudhal phool flower puja', category: 'desi' },
  { emoji: '🌼', label: 'marigold genda phool flower toran', category: 'desi' },
  { emoji: '🥭', label: 'mango aam summer fruit desi', category: 'desi' },
  { emoji: '🥥', label: 'coconut nariyal puja kerala beach', category: 'desi' },
  { emoji: '🐘', label: 'elephant hathi royal jaipur ganesh', category: 'desi' },
  { emoji: '🐅', label: 'tiger sher bagh bengal', category: 'desi' },
  { emoji: '🍛', label: 'curry biryani thali khana food', category: 'desi' },
  { emoji: '🫓', label: 'roti naan paratha khana', category: 'desi' },
  { emoji: '🥟', label: 'samosa momos snack food', category: 'desi' },
  { emoji: '🍢', label: 'kebab seekh street food', category: 'desi' },
  { emoji: '🍮', label: 'gulab jamun kheer mithai sweet', category: 'desi' },
  { emoji: '🍬', label: 'candy mithai toffee sweet', category: 'desi' },
  { emoji: '🎁', label: 'eidi gift tohfa rakhi diwali box', category: 'desi' },
  { emoji: '🎊', label: 'confetti jashn utsav celebration', category: 'desi' },
  { emoji: '🚩', label: 'saffron flag bhagwa jhanda', category: 'desi' },
  { emoji: '🔔', label: 'mandir ghanti bell aarti', category: 'desi' },
  { emoji: '📿', label: 'tasbih mala beads prayer', category: 'desi' },

  // Funny & Reactions (46)
  { emoji: '😂', label: 'laugh hasi funny lol comedy haha', category: 'funny' },
  { emoji: '🤣', label: 'rofl hasi lotpot hilarious mazak', category: 'funny' },
  { emoji: '😭', label: 'crying rona sad emotional aansu', category: 'funny' },
  { emoji: '🥹', label: 'emotional tears bhavuk cute', category: 'funny' },
  { emoji: '😱', label: 'shocked omg dar hairan baap re', category: 'funny' },
  { emoji: '🤯', label: 'mind blown dimag kharab explode wow', category: 'funny' },
  { emoji: '😲', label: 'astonished wah hairan omg', category: 'funny' },
  { emoji: '😮', label: 'open mouth oh wow reaction', category: 'funny' },
  { emoji: '🤔', label: 'thinking sochna hmm kya baat', category: 'funny' },
  { emoji: '🤨', label: 'eyebrow sus shaq doubt', category: 'funny' },
  { emoji: '😏', label: 'smirk attitude style clever', category: 'funny' },
  { emoji: '🫡', label: 'salute salaam respect boss', category: 'funny' },
  { emoji: '👏', label: 'clap taali wah applause', category: 'funny' },
  { emoji: '🙌', label: 'raised hands wah shabash praise', category: 'funny' },
  { emoji: '👍', label: 'thumbs up like badhiya mast', category: 'funny' },
  { emoji: '👎', label: 'thumbs down dislike bakwas', category: 'funny' },
  { emoji: '👌', label: 'ok mast zabardast ek number', category: 'funny' },
  { emoji: '🤌', label: 'chef kiss lajawab superb mast', category: 'funny' },
  { emoji: '✌️', label: 'peace victory jeet pose', category: 'funny' },
  { emoji: '🤙', label: 'call me bhai swag shaka', category: 'funny' },
  { emoji: '💪', label: 'muscle power takat gym body', category: 'funny' },
  { emoji: '👀', label: 'eyes aankhen dekhna watch look', category: 'funny' },
  { emoji: '💀', label: 'skull dead funny khatam meme', category: 'funny' },
  { emoji: '🤪', label: 'zany pagal crazy goofy masti', category: 'funny' },
  { emoji: '😜', label: 'wink tongue masti mazak naughty', category: 'funny' },
  { emoji: '😝', label: 'squint tongue tease funny', category: 'funny' },
  { emoji: '🥳', label: 'party birthday janamdin masti', category: 'funny' },
  { emoji: '🤠', label: 'cowboy hat hero style', category: 'funny' },
  { emoji: '🤡', label: 'clown joker popat meme', category: 'funny' },
  { emoji: '👻', label: 'ghost bhoot boo funny', category: 'funny' },
  { emoji: '👽', label: 'alien jadoo space funny', category: 'funny' },
  { emoji: '🤖', label: 'robot tech ai machine', category: 'funny' },
  { emoji: '🐸', label: 'frog mendhak meme funny', category: 'funny' },
  { emoji: '🐒', label: 'monkey bandar shararti masti', category: 'funny' },
  { emoji: '🙈', label: 'see no evil sharmila shy monkey', category: 'funny' },
  { emoji: '🙉', label: 'hear no evil monkey funny', category: 'funny' },
  { emoji: '🙊', label: 'speak no evil oops chup monkey', category: 'funny' },
  { emoji: '😤', label: 'angry gussa attitude huff', category: 'funny' },
  { emoji: '😡', label: 'furious lal gussa anger', category: 'funny' },
  { emoji: '😴', label: 'sleepy neend sota lazy', category: 'funny' },
  { emoji: '🥱', label: 'yawn bore alas sleepy', category: 'funny' },
  { emoji: '🫠', label: 'melting pighal awkward hot', category: 'funny' },
  { emoji: '🤫', label: 'shh chup secret raaz', category: 'funny' },
  { emoji: '🫣', label: 'peeking chupke dekhna shy', category: 'funny' },
  { emoji: '🤦', label: 'facepalm arey yaar oh no', category: 'funny' },
  { emoji: '🤷', label: 'shrug pata nahi dunno', category: 'funny' },

  // Social Badges (46)
  { emoji: '🔔', label: 'subscribe bell ghanti follow youtube', category: 'badges' },
  { emoji: '✅', label: 'verified blue tick done sahi check', category: 'badges' },
  { emoji: '☑️', label: 'checked box tick done', category: 'badges' },
  { emoji: '✔️', label: 'check mark sahi ok', category: 'badges' },
  { emoji: '🆕', label: 'new naya fresh badge update', category: 'badges' },
  { emoji: '🆓', label: 'free muft badge offer', category: 'badges' },
  { emoji: '🆙', label: 'up level upgrade badge', category: 'badges' },
  { emoji: '🆒', label: 'cool mast badge stylish', category: 'badges' },
  { emoji: '🆗', label: 'ok theek badge ready', category: 'badges' },
  { emoji: '🔝', label: 'top number one upar trending', category: 'badges' },
  { emoji: '🆘', label: 'sos help alert emergency', category: 'badges' },
  { emoji: '🔴', label: 'live stream dot red on air', category: 'badges' },
  { emoji: '▶️', label: 'play watch video reel subscribe', category: 'badges' },
  { emoji: '👍', label: 'like button pasand thumbs up', category: 'badges' },
  { emoji: '💬', label: 'comment reply baat social', category: 'badges' },
  { emoji: '🔗', label: 'link bio url swipe up', category: 'badges' },
  { emoji: '📲', label: 'share send forward story', category: 'badges' },
  { emoji: '🔖', label: 'save bookmark reel post', category: 'badges' },
  { emoji: '🏷️', label: 'tag price sale discount offer', category: 'badges' },
  { emoji: '📌', label: 'pin important highlight note', category: 'badges' },
  { emoji: '📍', label: 'location jagah map pin check in', category: 'badges' },
  { emoji: '🏆', label: 'winner trophy jeet number 1', category: 'badges' },
  { emoji: '🥇', label: 'first gold medal number 1', category: 'badges' },
  { emoji: '🥈', label: 'second silver medal 2', category: 'badges' },
  { emoji: '🥉', label: 'third bronze medal 3', category: 'badges' },
  { emoji: '🎖️', label: 'honor medal badge award', category: 'badges' },
  { emoji: '🏅', label: 'sports medal champion', category: 'badges' },
  { emoji: '🛡️', label: 'verified shield protect official', category: 'badges' },
  { emoji: '💎', label: 'vip diamond pro premium', category: 'badges' },
  { emoji: '⭐', label: 'five star rating review', category: 'badges' },
  { emoji: '🛍️', label: 'shop buy sale order', category: 'badges' },
  { emoji: '🎁', label: 'giveaway gift inaam surprise', category: 'badges' },
  { emoji: '📢', label: 'shoutout promo announce ad', category: 'badges' },
  { emoji: '📣', label: 'news breaking announcement', category: 'badges' },
  { emoji: '🔊', label: 'sound on volume awaz audio', category: 'badges' },
  { emoji: '🔇', label: 'mute silent chup', category: 'badges' },
  { emoji: '⏰', label: 'reminder alarm waqt time', category: 'badges' },
  { emoji: '⏳', label: 'coming soon wait intezar', category: 'badges' },
  { emoji: '💡', label: 'tip idea dimag trick', category: 'badges' },
  { emoji: '🔒', label: 'exclusive private lock vip', category: 'badges' },
  { emoji: '⚠️', label: 'warning savdhan alert caution', category: 'badges' },
  { emoji: '🚫', label: 'no mana stop forbidden', category: 'badges' },
  { emoji: '❌', label: 'cross wrong galat close', category: 'badges' },
  { emoji: '❓', label: 'question sawal qna poll', category: 'badges' },
  { emoji: '❗', label: 'alert dhyan important bang', category: 'badges' },
  { emoji: '‼️', label: 'breaking urgent double exclamation', category: 'badges' },

  // Arrows & Shapes (46)
  { emoji: '⬆️', label: 'up arrow teer upar swipe', category: 'arrows' },
  { emoji: '⬇️', label: 'down arrow teer niche', category: 'arrows' },
  { emoji: '⬅️', label: 'left arrow teer baaye', category: 'arrows' },
  { emoji: '➡️', label: 'right arrow teer daaye next', category: 'arrows' },
  { emoji: '↗️', label: 'up right arrow diagonal teer', category: 'arrows' },
  { emoji: '↘️', label: 'down right arrow diagonal teer', category: 'arrows' },
  { emoji: '↙️', label: 'down left arrow diagonal teer', category: 'arrows' },
  { emoji: '↖️', label: 'up left arrow diagonal teer', category: 'arrows' },
  { emoji: '↕️', label: 'vertical up down arrow', category: 'arrows' },
  { emoji: '↔️', label: 'horizontal left right arrow', category: 'arrows' },
  { emoji: '↩️', label: 'return back curved arrow', category: 'arrows' },
  { emoji: '↪️', label: 'forward curved arrow', category: 'arrows' },
  { emoji: '⤴️', label: 'curve up arrow teer', category: 'arrows' },
  { emoji: '⤵️', label: 'curve down arrow teer', category: 'arrows' },
  { emoji: '🔄', label: 'refresh cycle loop rotate', category: 'arrows' },
  { emoji: '🔁', label: 'repeat loop arrow', category: 'arrows' },
  { emoji: '🔀', label: 'shuffle mix arrow', category: 'arrows' },
  { emoji: '▶️', label: 'play triangle arrow', category: 'arrows' },
  { emoji: '◀️', label: 'reverse back triangle', category: 'arrows' },
  { emoji: '🔼', label: 'up triangle shape', category: 'arrows' },
  { emoji: '🔽', label: 'down triangle shape', category: 'arrows' },
  { emoji: '⏩', label: 'fast forward double arrow', category: 'arrows' },
  { emoji: '⏪', label: 'rewind back double arrow', category: 'arrows' },
  { emoji: '👆', label: 'point up ungli ishara upar', category: 'arrows' },
  { emoji: '👇', label: 'point down ungli ishara niche', category: 'arrows' },
  { emoji: '👈', label: 'point left ungli ishara', category: 'arrows' },
  { emoji: '👉', label: 'point right ungli ishara dekho', category: 'arrows' },
  { emoji: '🔴', label: 'red circle lal gola shape', category: 'arrows' },
  { emoji: '🟠', label: 'orange circle gola shape', category: 'arrows' },
  { emoji: '🟡', label: 'yellow circle peela gola shape', category: 'arrows' },
  { emoji: '🟢', label: 'green circle hara gola shape', category: 'arrows' },
  { emoji: '🔵', label: 'blue circle neela gola shape', category: 'arrows' },
  { emoji: '🟣', label: 'purple circle gola shape', category: 'arrows' },
  { emoji: '⚫', label: 'black circle kala gola shape', category: 'arrows' },
  { emoji: '⚪', label: 'white circle safed gola shape', category: 'arrows' },
  { emoji: '🟥', label: 'red square box chaukore', category: 'arrows' },
  { emoji: '🟧', label: 'orange square box shape', category: 'arrows' },
  { emoji: '🟨', label: 'yellow square box shape', category: 'arrows' },
  { emoji: '🟩', label: 'green square box shape', category: 'arrows' },
  { emoji: '🟦', label: 'blue square box shape', category: 'arrows' },
  { emoji: '🟪', label: 'purple square box shape', category: 'arrows' },
  { emoji: '🔶', label: 'orange diamond shape', category: 'arrows' },
  { emoji: '🔷', label: 'blue diamond shape', category: 'arrows' },
  { emoji: '🔺', label: 'red triangle tikon shape', category: 'arrows' },
  { emoji: '🔻', label: 'down triangle tikon shape', category: 'arrows' },
  { emoji: '💠', label: 'diamond crystal shape', category: 'arrows' },

  // Nature & Sparkles (46)
  { emoji: '🌸', label: 'cherry blossom phool flower gulabi', category: 'nature' },
  { emoji: '🌷', label: 'tulip phool flower spring', category: 'nature' },
  { emoji: '🌻', label: 'sunflower surajmukhi phool flower', category: 'nature' },
  { emoji: '💐', label: 'flower bouquet guldasta phool', category: 'nature' },
  { emoji: '🌹', label: 'red rose lal gulab phool', category: 'nature' },
  { emoji: '🌺', label: 'hibiscus phool flower red', category: 'nature' },
  { emoji: '🌼', label: 'daisy marigold phool flower', category: 'nature' },
  { emoji: '🪷', label: 'lotus kamal phool flower', category: 'nature' },
  { emoji: '🌿', label: 'leaf patta herb green nature', category: 'nature' },
  { emoji: '🍀', label: 'four leaf clover luck kismat', category: 'nature' },
  { emoji: '🍁', label: 'maple leaf patta autumn', category: 'nature' },
  { emoji: '🌴', label: 'palm tree beach goa tropical', category: 'nature' },
  { emoji: '🌲', label: 'pine tree pahad forest', category: 'nature' },
  { emoji: '🌵', label: 'cactus desert rajasthan', category: 'nature' },
  { emoji: '🦋', label: 'butterfly titli aesthetic nature', category: 'nature' },
  { emoji: '🐝', label: 'honeybee madhumakhi cute', category: 'nature' },
  { emoji: '🐞', label: 'ladybug cute insect', category: 'nature' },
  { emoji: '🌈', label: 'rainbow indradhanush satrangi sky', category: 'nature' },
  { emoji: '☀️', label: 'sun suraj dhoop bright summer', category: 'nature' },
  { emoji: '🌤️', label: 'sun cloud dhoop badal weather', category: 'nature' },
  { emoji: '⛅', label: 'partly cloudy mausam sky', category: 'nature' },
  { emoji: '☁️', label: 'cloud badal sky white', category: 'nature' },
  { emoji: '🌧️', label: 'rain barish barsaat monsoon', category: 'nature' },
  { emoji: '⛈️', label: 'thunderstorm toofan barish bijli', category: 'nature' },
  { emoji: '🌩️', label: 'lightning cloud bijli badal', category: 'nature' },
  { emoji: '❄️', label: 'snowflake barf winter thand snow', category: 'nature' },
  { emoji: '💧', label: 'water drop boond pani', category: 'nature' },
  { emoji: '🌊', label: 'ocean wave lehar samundar beach', category: 'nature' },
  { emoji: '🌕', label: 'full moon chand purnima night', category: 'nature' },
  { emoji: '🌙', label: 'crescent moon chand raat eid', category: 'nature' },
  { emoji: '🌛', label: 'moon face chand mama night', category: 'nature' },
  { emoji: '⭐', label: 'star sitara tara gold shine', category: 'nature' },
  { emoji: '🌟', label: 'glowing star chamakta sitara', category: 'nature' },
  { emoji: '🌠', label: 'shooting star tuta tara wish', category: 'nature' },
  { emoji: '✨', label: 'sparkles chamak glitter magic', category: 'nature' },
  { emoji: '💫', label: 'dizzy stars sitare orbit', category: 'nature' },
  { emoji: '🫧', label: 'bubbles bulbule aesthetic clean', category: 'nature' },
  { emoji: '🌅', label: 'sunrise subah golden hour', category: 'nature' },
  { emoji: '🌄', label: 'mountain sunrise pahad subah', category: 'nature' },
  { emoji: '🌆', label: 'sunset shaam evening city', category: 'nature' },
  { emoji: '🌌', label: 'milky way galaxy space stars', category: 'nature' },
  { emoji: '🏔️', label: 'snow mountain himalaya pahad travel', category: 'nature' },
  { emoji: '🌋', label: 'volcano jwalamukhi fire lava', category: 'nature' },
  { emoji: '🏝️', label: 'island tapu beach vacation', category: 'nature' },
  { emoji: '⛱️', label: 'beach umbrella summer', category: 'nature' },
  { emoji: '🕊️', label: 'white bird kabootar peace sky', category: 'nature' },
];

export const STICKER_PALETTE = STICKER_LIBRARY.slice(0, 16).map((s) => s.emoji);

export const TEXT_COLORS = ['#FFFFFF', '#09090B', '#FF3B5C', '#FBBF24', '#34D399', '#60A5FA', '#F472B6'];
export const TEXT_BG_STYLES: { id: TextBgStyleId; label: string; className: string }[] = [
  { id: 'none', label: 'Plain', className: 'bg-transparent' },
  { id: 'label', label: 'Label', className: '' },
  { id: 'outline', label: 'Outline', className: 'bg-transparent' },
  { id: 'shadow', label: 'Shadow', className: 'bg-transparent' },
];

export const FONT_STYLES: { id: FontStyleId; label: string; className: string }[] = [
  { id: 'modern', label: 'Modern', className: 'font-semibold tracking-normal' },
  { id: 'classic', label: 'Classic', className: 'font-serif font-medium italic tracking-wide' },
  { id: 'mono', label: 'Mono', className: 'font-mono font-semibold' },
  { id: 'poster', label: 'Poster', className: 'font-black tracking-widest uppercase' },
  { id: 'handwritten', label: 'Handwritten', className: 'font-serif italic tracking-wide' },
  { id: 'bold', label: 'Bold', className: 'font-extrabold tracking-tight' },
];

export const TEXT_ANIMATIONS: { id: TextAnimationId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'fade', label: 'Fade' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'glow', label: 'Glow' },
];

export interface EffectCategoryTab {
  id: EffectCategoryId;
  label: string;
}

export interface VisualEffectMeta {
  id: EffectId;
  label: string;
  category: Exclude<EffectCategoryId, 'all'>;
  glyph: string;
  accent: string;
}

export const EFFECT_CATEGORIES: EffectCategoryTab[] = [
  { id: 'all', label: 'All (62+)' },
  { id: 'slide', label: 'Slide & Move' },
  { id: 'fade', label: 'Fade & Dissolve' },
  { id: 'zoom', label: 'Zoom & Spin' },
  { id: 'glitch', label: 'Glitch & Retro' },
  { id: 'light', label: 'Light & Sparkle' },
];

export const VISUAL_EFFECTS: VisualEffectMeta[] = [
  // Slide & Directional Moves (15)
  { id: 'slide_left', label: 'Slide Left', category: 'slide', glyph: '⬅️', accent: '#EC4899' },
  { id: 'slide_right', label: 'Slide Right', category: 'slide', glyph: '➡️', accent: '#EC4899' },
  { id: 'slide_up', label: 'Slide Up', category: 'slide', glyph: '⬆️', accent: '#8B5CF6' },
  { id: 'slide_down', label: 'Slide Down', category: 'slide', glyph: '⬇️', accent: '#8B5CF6' },
  { id: 'push_left', label: 'Smooth Push Left', category: 'slide', glyph: '⏪', accent: '#EC4899' },
  { id: 'push_right', label: 'Push Right', category: 'slide', glyph: '⏩', accent: '#EC4899' },
  { id: 'push_up', label: 'Push Up', category: 'slide', glyph: '⏫', accent: '#8B5CF6' },
  { id: 'push_down', label: 'Push Down', category: 'slide', glyph: '⏬', accent: '#8B5CF6' },
  { id: 'diag_top_left', label: 'Diagonal Top-Left', category: 'slide', glyph: '↖️', accent: '#F472B6' },
  { id: 'diag_bottom_right', label: 'Diagonal Bot-Right', category: 'slide', glyph: '↘️', accent: '#F472B6' },
  { id: 'whip_pan_left', label: 'Whip Pan Left', category: 'slide', glyph: '💨', accent: '#A855F7' },
  { id: 'whip_pan_right', label: 'Whip Pan Right', category: 'slide', glyph: '🌪️', accent: '#A855F7' },
  { id: 'curtain_open', label: 'Curtain Open', category: 'slide', glyph: '🎭', accent: '#EC4899' },
  { id: 'curtain_close', label: 'Curtain Close', category: 'slide', glyph: '🚪', accent: '#EC4899' },
  { id: 'elastic_bounce', label: 'Elastic Bounce In', category: 'slide', glyph: '🏀', accent: '#8B5CF6' },

  // Fade & Smooth Vanish (12)
  { id: 'smooth_fade_out', label: 'Smooth Fade Out', category: 'fade', glyph: '🌫️', accent: '#A855F7' },
  { id: 'cross_dissolve', label: 'Cross Dissolve', category: 'fade', glyph: '🫧', accent: '#8B5CF6' },
  { id: 'soft_blur_vanish', label: 'Soft Blur Vanish', category: 'fade', glyph: '💠', accent: '#EC4899' },
  { id: 'dreamy_mist', label: 'Dreamy Mist Fade', category: 'fade', glyph: '☁️', accent: '#C084FC' },
  { id: 'dip_black', label: 'Dip to Black', category: 'fade', glyph: '🌑', accent: '#6366F1' },
  { id: 'dip_white', label: 'Dip to White', category: 'fade', glyph: '🌕', accent: '#F472B6' },
  { id: 'flash_white', label: 'Flash White', category: 'fade', glyph: '⚡', accent: '#FBBF24' },
  { id: 'vignette', label: 'Vignette Fade', category: 'fade', glyph: '🕶️', accent: '#8B5CF6' },
  { id: 'ghost_trail', label: 'Ghost Trail', category: 'fade', glyph: '👻', accent: '#C084FC' },
  { id: 'ripple_dissolve', label: 'Ripple Dissolve', category: 'fade', glyph: '🌊', accent: '#38BDF8' },
  { id: 'pixel_dissolve', label: 'Pixel Dissolve', category: 'fade', glyph: '🧊', accent: '#EC4899' },
  { id: 'iris_circle_close', label: 'Iris Circle Close', category: 'fade', glyph: '⭕', accent: '#8B5CF6' },

  // Zoom, Shake & Rotation (15)
  { id: 'zoom', label: 'Zoom Beat', category: 'zoom', glyph: '💓', accent: '#EC4899' },
  { id: 'ken_burns_in', label: 'Slow Zoom In', category: 'zoom', glyph: '🔍', accent: '#8B5CF6' },
  { id: 'slow_zoom_out', label: 'Slow Zoom Out', category: 'zoom', glyph: '🔭', accent: '#8B5CF6' },
  { id: 'crash_zoom', label: 'Crash Zoom', category: 'zoom', glyph: '💥', accent: '#F43F5E' },
  { id: 'spin_cw', label: 'Spin 360° CW', category: 'zoom', glyph: '🔄', accent: '#A855F7' },
  { id: 'spin_ccw', label: 'Spin 360° CCW', category: 'zoom', glyph: '🔃', accent: '#A855F7' },
  { id: 'tilt_left', label: 'Tilt Left', category: 'zoom', glyph: '📐', accent: '#EC4899' },
  { id: 'tilt_right', label: 'Tilt Right', category: 'zoom', glyph: '📏', accent: '#EC4899' },
  { id: 'camera_shake', label: 'Camera Shake', category: 'zoom', glyph: '📳', accent: '#F472B6' },
  { id: 'earthquake', label: 'Earthquake Rumble', category: 'zoom', glyph: '🌋', accent: '#F43F5E' },
  { id: 'heartbeat_pulse', label: 'Heartbeat Pulse', category: 'zoom', glyph: '💗', accent: '#EC4899' },
  { id: 'swing_pendulum', label: 'Swing Pendulum', category: 'zoom', glyph: '🕰️', accent: '#8B5CF6' },
  { id: 'flip_horizontal', label: 'Flip Horizontal', category: 'zoom', glyph: '↔️', accent: '#C084FC' },
  { id: 'flip_vertical', label: 'Flip Vertical', category: 'zoom', glyph: '↕️', accent: '#C084FC' },
  { id: 'card_flip_3d', label: '3D Card Flip', category: 'zoom', glyph: '🃏', accent: '#EC4899' },

  // Glitch, Retro & Cinema (10)
  { id: 'glitch', label: 'Cyber Glitch', category: 'glitch', glyph: '👾', accent: '#EC4899' },
  { id: 'rgb_split', label: 'RGB Split', category: 'glitch', glyph: '🌈', accent: '#8B5CF6' },
  { id: 'vhs', label: 'VHS Retro', category: 'glitch', glyph: '📼', accent: '#F43F5E' },
  { id: 'old_film_grain', label: 'Old Film Grain', category: 'glitch', glyph: '🎞️', accent: '#F59E0B' },
  { id: 'cinema_letterbox', label: 'Cinema Letterbox', category: 'glitch', glyph: '🎬', accent: '#8B5CF6' },
  { id: 'neon_edge_glow', label: 'Neon Edge Glow', category: 'glitch', glyph: '🟣', accent: '#EC4899' },
  { id: 'chromatic_blur', label: 'Chromatic Blur', category: 'glitch', glyph: '🔮', accent: '#A855F7' },
  { id: 'tv_static', label: 'TV Static', category: 'glitch', glyph: '📺', accent: '#94A3B8' },
  { id: 'mirror_split', label: 'Mirror Split', category: 'glitch', glyph: '🪞', accent: '#38BDF8' },
  { id: 'kaleidoscope', label: 'Kaleidoscope', category: 'glitch', glyph: '💠', accent: '#EC4899' },

  // Light, Bokeh & Sparkle (10)
  { id: 'sparkle', label: 'Golden Sparkle', category: 'light', glyph: '✨', accent: '#FBBF24' },
  { id: 'floating_bokeh', label: 'Floating Bokeh', category: 'light', glyph: '🫧', accent: '#F472B6' },
  { id: 'sun_flare', label: 'Sun Flare', category: 'light', glyph: '☀️', accent: '#F59E0B' },
  { id: 'prism_rainbow', label: 'Prism Rainbow', category: 'light', glyph: '🌟', accent: '#EC4899' },
  { id: 'raindrops', label: 'Raindrops', category: 'light', glyph: '🌧️', accent: '#38BDF8' },
  { id: 'snowfall', label: 'Snowfall', category: 'light', glyph: '❄️', accent: '#E0F2FE' },
  { id: 'fire_embers', label: 'Fire Embers', category: 'light', glyph: '🔥', accent: '#F97316' },
  { id: 'soft_glow', label: 'Soft Glow', category: 'light', glyph: '🕯️', accent: '#FBBF24' },
  { id: 'spotlight', label: 'Spotlight', category: 'light', glyph: '🔦', accent: '#C084FC' },
  { id: 'strobe_flash', label: 'Strobe Flash', category: 'light', glyph: '📸', accent: '#EC4899' },
];

export function resolveActiveEffectId(clipEffect?: EffectId | null, globalEffect?: EffectId | null): EffectId {
  if (clipEffect && clipEffect !== 'none') return clipEffect;
  return globalEffect || 'none';
}

export function getEffectCssClass(effectId?: EffectId | null): string {
  if (!effectId || effectId === 'none') return '';
  if (effectId === 'glitch') return 'effect-glitch';
  if (effectId === 'zoom') return 'effect-zoom-beat';
  return `fx-${effectId.replace(/_/g, '-')}`;
}

export const FRAME_CATEGORIES: { id: FrameCategoryId; label: string; emoji: string }[] = [
  { id: 'all', label: 'All', emoji: '🖼️' },
  { id: 'smoke', label: 'Smoke & Mist', emoji: '🌫️' },
  { id: 'lightning', label: 'Lightning', emoji: '⚡' },
  { id: 'flowers', label: 'Real Flowers', emoji: '🌹' },
  { id: 'lights', label: 'Lights & Glow', emoji: '✨' },
  { id: 'neon', label: 'Neon & Party', emoji: '🌈' },
  { id: 'festival', label: 'Royal Festival', emoji: '🪔' },
];

export const ANIMATED_FRAME_PRESETS: AnimatedFramePreset[] = [
  // Smoke & Mystical Fog
  { id: 'frame_mystic_white_fog', name: 'Mystic White Smoke', category: 'smoke', styleType: 'smoke', primaryColor: '#F8FAFC', secondaryColor: '#CBD5E1', accentColor: '#E2E8F0', emojis: ['🌫️', '✨', '🤍'], borderStyle: 'glow', speed: 'slow', thickness: 4 },
  { id: 'frame_golden_incense', name: 'Golden Dhoop Mist', category: 'smoke', styleType: 'smoke', primaryColor: '#FDE047', secondaryColor: '#F59E0B', accentColor: '#FEF3C7', emojis: ['🌫️', '✨', '🕯️'], borderStyle: 'glow', speed: 'medium', thickness: 4 },
  { id: 'frame_purple_haze', name: 'Royal Violet Fog', category: 'smoke', styleType: 'smoke', primaryColor: '#C084FC', secondaryColor: '#7C3AED', accentColor: '#E9D5FF', emojis: ['🌫️', '💜', '✨'], borderStyle: 'gradient', speed: 'slow', thickness: 4 },
  { id: 'frame_emerald_aura', name: 'Jade Forest Mist', category: 'smoke', styleType: 'smoke', primaryColor: '#6EE7B7', secondaryColor: '#059669', accentColor: '#D1FAE5', emojis: ['🌫️', '🍃', '✨'], borderStyle: 'glow', speed: 'slow', thickness: 3 },
  { id: 'frame_crimson_smoke', name: 'Crimson Velvet Smoke', category: 'smoke', styleType: 'smoke', primaryColor: '#FB7185', secondaryColor: '#BE123C', accentColor: '#FFE4E6', emojis: ['🌫️', '🔥', '✨'], borderStyle: 'ornate', speed: 'medium', thickness: 4 },
  { id: 'frame_ice_cloud', name: 'Arctic Frost Vapor', category: 'smoke', styleType: 'smoke', primaryColor: '#BAE6FD', secondaryColor: '#0284C7', accentColor: '#F0F9FF', emojis: ['❄️', '🌫️', '💠'], borderStyle: 'gradient', speed: 'medium', thickness: 3 },

  // Lightning & Thunder
  { id: 'frame_thunder_blue', name: 'Electric Blue Storm', category: 'lightning', styleType: 'lightning', primaryColor: '#38BDF8', secondaryColor: '#2563EB', accentColor: '#E0F2FE', emojis: ['⚡', '🌩️', '💠'], borderStyle: 'glow', speed: 'fast', thickness: 4 },
  { id: 'frame_thor_gold', name: 'Golden Thunder Strike', category: 'lightning', styleType: 'lightning', primaryColor: '#FACC15', secondaryColor: '#EA580C', accentColor: '#FEF9C3', emojis: ['⚡', '✨', '🔥'], borderStyle: 'double', speed: 'fast', thickness: 5 },
  { id: 'frame_violet_plasma', name: 'Violet Plasma Arcs', category: 'lightning', styleType: 'lightning', primaryColor: '#E879F9', secondaryColor: '#7C3AED', accentColor: '#FAE8FF', emojis: ['⚡', '🟣', '💥'], borderStyle: 'glow', speed: 'fast', thickness: 4 },
  { id: 'frame_crimson_volt', name: 'Crimson High Volt', category: 'lightning', styleType: 'lightning', primaryColor: '#F43F5E', secondaryColor: '#DC2626', accentColor: '#FFE4E6', emojis: ['⚡', '🔥', '💥'], borderStyle: 'ornate', speed: 'fast', thickness: 5 },
  { id: 'frame_emerald_surge', name: 'Emerald Tesla Surge', category: 'lightning', styleType: 'lightning', primaryColor: '#34D399', secondaryColor: '#06B6D4', accentColor: '#ECFDF5', emojis: ['⚡', '💚', '✨'], borderStyle: 'gradient', speed: 'medium', thickness: 4 },
  { id: 'frame_storm_king', name: 'Monsoon Cloud Flash', category: 'lightning', styleType: 'lightning', primaryColor: '#93C5FD', secondaryColor: '#4F46E5', accentColor: '#FFFFFF', emojis: ['🌩️', '⚡', '✨'], borderStyle: 'glow', speed: 'medium', thickness: 4 },

  // Realistic Showering Flowers
  { id: 'frame_rose_shower', name: 'Red Rose Petals', category: 'flowers', styleType: 'flowers', primaryColor: '#F43F5E', secondaryColor: '#E11D48', accentColor: '#FFE4E6', emojis: ['🌹', '🌺', '❤️'], borderStyle: 'ornate', speed: 'medium', thickness: 4 },
  { id: 'frame_marigold_genda', name: 'Marigold Genda Phool', category: 'flowers', styleType: 'flowers', primaryColor: '#F97316', secondaryColor: '#FACC15', accentColor: '#FFEDD5', emojis: ['🌼', '🧡', '✨'], borderStyle: 'double', speed: 'medium', thickness: 5 },
  { id: 'frame_sakura_blossom', name: 'Pink Sakura Shower', category: 'flowers', styleType: 'flowers', primaryColor: '#F472B6', secondaryColor: '#FBCFE8', accentColor: '#FFF1F2', emojis: ['🌸', '🌷', '💮'], borderStyle: 'glow', speed: 'slow', thickness: 4 },
  { id: 'frame_lotus_royal', name: 'Royal Lotus Drift', category: 'flowers', styleType: 'flowers', primaryColor: '#EC4899', secondaryColor: '#C084FC', accentColor: '#FCE7F3', emojis: ['🪷', '🌸', '✨'], borderStyle: 'ornate', speed: 'slow', thickness: 4 },
  { id: 'frame_jasmine_garland', name: 'Mogra & Sunburst', category: 'flowers', styleType: 'flowers', primaryColor: '#FDE047', secondaryColor: '#F8FAFC', accentColor: '#4ADE80', emojis: ['🌻', '🌼', '🍃'], borderStyle: 'dashed', speed: 'medium', thickness: 4 },
  { id: 'frame_bouquet_fest', name: 'Spring Rose Shower', category: 'flowers', styleType: 'flowers', primaryColor: '#FB7185', secondaryColor: '#A855F7', accentColor: '#FDE047', emojis: ['🌹', '🌸', '💐'], borderStyle: 'gradient', speed: 'fast', thickness: 4 },

  // Royal Lights & Fireflies
  { id: 'frame_fairy_gold', name: 'Golden Fairy Lights', category: 'lights', styleType: 'lights', primaryColor: '#FDE047', secondaryColor: '#F59E0B', accentColor: '#FEF08A', emojis: ['✨', '⭐', '🌟'], borderStyle: 'glow', speed: 'medium', thickness: 4 },
  { id: 'frame_firefly_night', name: 'Golden Fireflies', category: 'lights', styleType: 'lights', primaryColor: '#FBBF24', secondaryColor: '#A3E635', accentColor: '#FDE047', emojis: ['🌟', '✨', '💛'], borderStyle: 'glow', speed: 'slow', thickness: 3 },
  { id: 'frame_stardust_fall', name: 'Stardust Cascade', category: 'lights', styleType: 'lights', primaryColor: '#C084FC', secondaryColor: '#F472B6', accentColor: '#E9D5FF', emojis: ['💫', '✨', '🌟'], borderStyle: 'glow', speed: 'slow', thickness: 4 },
  { id: 'frame_winter_sparkle', name: 'Crystal Snow Glow', category: 'lights', styleType: 'lights', primaryColor: '#7DD3FC', secondaryColor: '#E0F2FE', accentColor: '#38BDF8', emojis: ['❄️', '✨', '💠'], borderStyle: 'dashed', speed: 'slow', thickness: 3 },
  { id: 'frame_diamond_rain', name: 'Diamond Spark Rain', category: 'lights', styleType: 'lights', primaryColor: '#F8FAFC', secondaryColor: '#FDE68A', accentColor: '#93C5FD', emojis: ['💎', '✨', '⭐'], borderStyle: 'double', speed: 'fast', thickness: 4 },
  { id: 'frame_champagne_shimmer', name: 'Champagne Shimmer', category: 'lights', styleType: 'lights', primaryColor: '#FBCFE8', secondaryColor: '#FCD34D', accentColor: '#FFFBEB', emojis: ['✨', '🥂', '💫'], borderStyle: 'gradient', speed: 'medium', thickness: 4 },

  // Up-Down Neon & Party Lights
  { id: 'frame_rgb_marquee', name: 'RGB Party Bulbs', category: 'neon', styleType: 'neon', primaryColor: '#EC4899', secondaryColor: '#22D3EE', accentColor: '#A855F7', emojis: ['💡', '🟣', '🔵'], borderStyle: 'marquee', speed: 'fast', thickness: 5 },
  { id: 'frame_cyber_pulse', name: 'Cyber Neon Pulse', category: 'neon', styleType: 'neon', primaryColor: '#06B6D4', secondaryColor: '#D946EF', accentColor: '#67E8F9', emojis: ['⚡', '🔷', '✨'], borderStyle: 'glow', speed: 'fast', thickness: 4 },
  { id: 'frame_dj_laser', name: 'DJ Laser Wave', category: 'neon', styleType: 'neon', primaryColor: '#8B5CF6', secondaryColor: '#EC4899', accentColor: '#F43F5E', emojis: ['🎶', '⚡', '🟣'], borderStyle: 'marquee', speed: 'fast', thickness: 5 },
  { id: 'frame_electric_emerald', name: 'Electric Emerald Beat', category: 'neon', styleType: 'neon', primaryColor: '#10B981', secondaryColor: '#22D3EE', accentColor: '#A7F3D0', emojis: ['💚', '⚡', '🟢'], borderStyle: 'glow', speed: 'medium', thickness: 4 },
  { id: 'frame_sunset_arcade', name: 'Arcade Sunset Neon', category: 'neon', styleType: 'neon', primaryColor: '#F97316', secondaryColor: '#EC4899', accentColor: '#FACC15', emojis: ['🔥', '💡', '⚡'], borderStyle: 'marquee', speed: 'fast', thickness: 4 },
  { id: 'frame_ultraviolet', name: 'Ultra Violet Flow', category: 'neon', styleType: 'neon', primaryColor: '#7C3AED', secondaryColor: '#38BDF8', accentColor: '#F472B6', emojis: ['🟪', '✨', '💠'], borderStyle: 'gradient', speed: 'medium', thickness: 4 },

  // Golden & Festival Borders
  { id: 'frame_diwali_diya', name: 'Diwali Diya Gold', category: 'festival', styleType: 'festival', primaryColor: '#F59E0B', secondaryColor: '#EA580C', accentColor: '#FEF08A', emojis: ['🪔', '✨', '💛'], borderStyle: 'ornate', speed: 'medium', thickness: 5 },
  { id: 'frame_shadi_royal', name: 'Royal Wedding Gold', category: 'festival', styleType: 'festival', primaryColor: '#EAB308', secondaryColor: '#BE123C', accentColor: '#FEF3C7', emojis: ['👑', '✨', '🌺'], borderStyle: 'double', speed: 'slow', thickness: 5 },
  { id: 'frame_eid_crescent', name: 'Eid Mubarak Noor', category: 'festival', styleType: 'festival', primaryColor: '#10B981', secondaryColor: '#FBBF24', accentColor: '#D1FAE5', emojis: ['🌙', '⭐', '✨'], borderStyle: 'ornate', speed: 'slow', thickness: 4 },
  { id: 'frame_holi_splash', name: 'Rangoli Color Glow', category: 'festival', styleType: 'festival', primaryColor: '#EC4899', secondaryColor: '#FACC15', accentColor: '#22D3EE', emojis: ['🎨', '🌸', '✨'], borderStyle: 'gradient', speed: 'fast', thickness: 5 },
  { id: 'frame_temple_brass', name: 'Mandir Brass Glow', category: 'festival', styleType: 'festival', primaryColor: '#D97706', secondaryColor: '#FDE047', accentColor: '#FFFBEB', emojis: ['🔔', '🪔', '🌼'], borderStyle: 'double', speed: 'slow', thickness: 5 },
  { id: 'frame_navratri_spark', name: 'Utsav Shimmer Arch', category: 'festival', styleType: 'festival', primaryColor: '#F43F5E', secondaryColor: '#F59E0B', accentColor: '#FDE68A', emojis: ['🎊', '✨', '🪔'], borderStyle: 'marquee', speed: 'medium', thickness: 4 },
];

const FRAME_ADJECTIVES = [
  'Royal', 'Radiant', 'Velvet', 'Celestial', 'Bling', 'Dazzling', 'Luminous', 'Utsav',
  'Dreamy', 'Prism', 'Saffron', 'Starlit', 'Glamour', 'Aurora', 'Festive', 'Spark',
  'Imperial', 'Mystic', 'Stormy', 'Golden', 'Ruby', 'Emerald', 'Sapphire', 'Silk',
];

const FRAME_PALETTES: Array<{ p: string; s: string; a: string }> = [
  { p: '#F59E0B', s: '#EC4899', a: '#FEF08A' },
  { p: '#22D3EE', s: '#8B5CF6', a: '#E0F2FE' },
  { p: '#F43F5E', s: '#FB923C', a: '#FFE4E6' },
  { p: '#10B981', s: '#FACC15', a: '#D1FAE5' },
  { p: '#C084FC', s: '#38BDF8', a: '#F3E8FF' },
  { p: '#EAB308', s: '#DC2626', a: '#FEF3C7' },
  { p: '#F8FAFC', s: '#94A3B8', a: '#FFFFFF' },
  { p: '#38BDF8', s: '#2563EB', a: '#E0F2FE' },
];

export function generateFramePresetsBatch(
  category: FrameCategoryId,
  page: number,
  pageSize = 24
): AnimatedFramePreset[] {
  const basePool =
    category === 'all'
      ? ANIMATED_FRAME_PRESETS
      : ANIMATED_FRAME_PRESETS.filter((f) => f.category === category);
  const borderStyles: AnimatedFramePreset['borderStyle'][] = [
    'glow',
    'marquee',
    'ornate',
    'double',
    'gradient',
    'dashed',
  ];
  const speeds: AnimatedFramePreset['speed'][] = ['slow', 'medium', 'fast'];
  const offset = (page - 1) * pageSize;

  return Array.from({ length: pageSize }, (_, idx) => {
    const seed = offset + idx;
    if (page === 1 && seed < basePool.length) {
      return basePool[seed];
    }
    const template = basePool[seed % basePool.length];
    const pal = FRAME_PALETTES[(seed + page) % FRAME_PALETTES.length];
    const adj = FRAME_ADJECTIVES[(seed * 3 + page) % FRAME_ADJECTIVES.length];
    return {
      ...template,
      id: `${template.id}_p${page}_${idx}`,
      name: `${adj} ${template.name.split(' ').slice(-2).join(' ')}`,
      primaryColor: pal.p,
      secondaryColor: pal.s,
      accentColor: pal.a,
      borderStyle: borderStyles[(seed + 1) % borderStyles.length],
      speed: speeds[seed % speeds.length],
      thickness: 3 + (seed % 3),
    };
  });
}

export type PhotoCategoryId =
  | 'trending'
  | 'bollywood'
  | 'hollywood'
  | 'nature'
  | 'love'
  | 'shayari'
  | 'cars'
  | 'devotional';

export interface HdPhotoItem {
  id: string;
  title: string;
  category: PhotoCategoryId;
  thumbUrl: string;
  hdUrl: string;
  width: number;
  height: number;
  tags: string;
  creator?: string;
}

export interface HdPhotoFetchCursor {
  termIdx: number;
  ovPage: number;
  wmOffset: number;
  wpOffset: number;
}

export const PHOTO_CATEGORIES: {
  id: PhotoCategoryId;
  label: string;
  emoji: string;
  searchTerms: string[];
}[] = [
  {
    id: 'trending',
    label: 'Trending',
    emoji: '🔥',
    searchTerms: [
      'diwali lights', 'taj mahal sunset', 'neon city night', 'mumbai skyline',
      'holi festival', 'aurora night', 'golden hour beach', 'jaipur hawa mahal',
      'cyberpunk street', 'snow mountain peak', 'paris eiffel sunset', 'cherry blossom',
      'dubai marina night', 'kerala backwaters', 'luxury yacht sunset', 'fireworks night',
      'street photography night', 'desert sunset', 'tropical island', 'london night bridge',
      'tokyo crossing', 'santorini sunset', 'maldives ocean', 'varanasi ghats',
      'autumn forest path', 'waterfall rainbow', 'hot air balloons', 'milky way stars',
      'lavender field', 'canyon sunrise',
    ],
  },
  {
    id: 'bollywood',
    label: 'Bollywood',
    emoji: '🎬',
    searchTerms: [
      'Bollywood', 'jaipur palace', 'holi festival india', 'indian bridal wedding',
      'mumbai marine drive', 'udaipur lake palace', 'rajasthan folk dance', 'diwali celebration',
      'indian classical dance', 'indian saree', 'kashmir dal lake', 'mysore palace lights',
      'jodhpur blue city', 'indian wedding stage', 'mehndi henna', 'taj mahal agra',
      'jaisalmer fort', 'hyderabad charminar', 'indian cinema', 'indian festival lanterns',
      'goa sunset beach', 'varanasi evening', 'indian lehenga', 'kolkata victoria memorial',
      'delhi india gate', 'shimla hills', 'indian peacock', 'jaipur amber fort',
      'rishikesh ganga', 'indian classical music',
    ],
  },
  {
    id: 'hollywood',
    label: 'Hollywood',
    emoji: '🌟',
    searchTerms: [
      'Hollywood', 'hollywood sign', 'cinema marquee night', 'los angeles skyline',
      'new york times square', 'tokyo neon night', 'vintage film camera', 'red carpet cinema',
      'beverly hills palms', 'sunset boulevard', 'movie theater', 'brooklyn bridge night',
      'chicago skyline night', 'london west end', 'las vegas neon', 'golden gate fog',
      'retro diner neon', 'california coast sunset', 'miami beach neon', 'cinematic rain street',
      'classic vintage car', 'manhattan twilight', 'santa monica pier', 'paris cinema street',
      'neon alley night', 'concert stage lights', 'jazz club night', 'orchestra hall',
      'film studio lights', 'neon reflections',
    ],
  },
  {
    id: 'nature',
    label: 'Nature',
    emoji: '🌿',
    searchTerms: [
      'waterfall forest', 'mountain lake', 'emerald falls', 'himalaya snow peaks',
      'kerala backwaters', 'autumn forest', 'cherry blossom garden', 'tropical beach palms',
      'aurora borealis', 'misty pine mountains', 'ocean waves sunset', 'canyon sunrise',
      'alpine meadow', 'sunflower field', 'bamboo forest', 'coral reef ocean',
      'desert sand dunes', 'glacial lake reflection', 'rainforest river', 'starry night sky',
      'volcano sunrise', 'lavender field sunset', 'frozen waterfall', 'tropical island lagoon',
      'redwood forest mist', 'lotus pond morning', 'valley sunrise clouds', 'wildflower meadow',
      'coastal cliffs', 'mountain stream',
    ],
  },
  {
    id: 'love',
    label: 'Love & Romantic',
    emoji: '❤️',
    searchTerms: [
      'romantic sunset', 'couple sunset', 'red rose', 'heart lights bokeh',
      'beach couple walk', 'candlelight dinner', 'pink sunset sky', 'wedding rings flowers',
      'couple silhouette', 'paris romantic street', 'cherry blossom couple', 'rain umbrella couple',
      'lavender sunset', 'golden hour portrait', 'rose petals', 'love lock bridge',
      'starry night couple', 'ocean sunset horizon', 'vintage love letter', 'flower bouquet',
      'moonlight beach', 'romantic pier twilight', 'crimson rose drops', 'warm fairy lights',
      'venice gondola sunset', 'sunset embrace', 'pink clouds ocean', 'garden arch flowers',
      'heart sparkler night', 'tulip garden sunrise',
    ],
  },
  {
    id: 'shayari',
    label: 'Shayari Backgrounds',
    emoji: '✍️',
    searchTerms: [
      'rain night', 'rose rain drops', 'moonlight ocean', 'candle dark aesthetic',
      'lonely street lamp', 'misty forest dark', 'night city bokeh', 'raindrop window',
      'full moon clouds', 'autumn fallen leaves', 'sunset silhouette alone', 'dark ocean waves',
      'vintage diary pen', 'night train window', 'foggy road night', 'purple twilight sky',
      'cherry blossom night', 'lantern night glow', 'dark mountain mist', 'golden sparkler',
      'desert night stars', 'coffee rain window', 'melancholy sunset', 'silhouette mountain dusk',
      'campfire night sparks', 'purple nebula sky', 'rainy neon reflections', 'midnight pier lights',
      'urdu calligraphy', 'poetry candle',
    ],
  },
  {
    id: 'cars',
    label: 'Cars & Bikes',
    emoji: '🏎️',
    searchTerms: [
      'lamborghini ferrari', 'sports car', 'ducati motorcycle', 'supercar night',
      'royal enfield', 'kawasaki ninja', 'porsche 911', 'ford mustang',
      'classic muscle car', 'drift car', 'yamaha r1', 'bmw m4',
      'mercedes amg', 'harley davidson', 'formula 1 racing', 'motogp racing',
      'offroad jeep mountain', 'vintage rolls royce', 'bugatti chiron', 'mclaren supercar',
      'street bike night', 'car headlights rain', 'motorcycle sunset road', 'nissan gtr',
      'audi r8', 'camaro ss', 'corvette stingray', 'cafe racer motorcycle',
      'ktm duke', 'luxury car',
    ],
  },
  {
    id: 'devotional',
    label: 'Devotional',
    emoji: '🪔',
    searchTerms: [
      'varanasi ganga aarti', 'golden temple amritsar', 'temple diya', 'kedarnath temple',
      'badrinath temple', 'tirupati temple', 'meenakshi temple', 'akshardham temple',
      'somnath temple', 'dwarka temple', 'jagannath puri', 'konark sun temple',
      'rameshwaram temple', 'mahabodhi temple', 'lotus temple delhi', 'iskcon temple',
      'ganesha idol', 'shiva statue', 'krishna flute', 'durga puja pandal',
      'navratri garba lights', 'diwali diya lamps', 'himalayan monastery', 'meditation sunrise',
      'sacred river morning', 'incense smoke temple', 'bodhi tree', 'haridwar ganga',
      'pushkar lake', 'kashi vishwanath',
    ],
  },
];

export const CURATED_HD_PHOTOS: HdPhotoItem[] = [
  // Trending
  { id: 'hd_tr_1', title: 'Hawa Mahal Festival Lights', category: 'trending', thumbUrl: 'https://live.staticflickr.com/3939/14989714094_149dd92676_b.jpg', hdUrl: 'https://live.staticflickr.com/3939/14989714094_149dd92676_b.jpg', width: 1024, height: 683, tags: 'trending diwali lights jaipur palace india viral', creator: 'Studio Curated' },
  { id: 'hd_tr_2', title: 'Taj Mahal Sunset Glow', category: 'trending', thumbUrl: 'https://live.staticflickr.com/1387/543379547_5b076c5a57_b.jpg', hdUrl: 'https://live.staticflickr.com/1387/543379547_5b076c5a57_b.jpg', width: 1024, height: 685, tags: 'trending taj mahal agra sunset india aesthetic', creator: 'Studio Curated' },
  { id: 'hd_tr_3', title: 'Diwali Night Illumination', category: 'trending', thumbUrl: 'https://live.staticflickr.com/65535/52453878277_1791b3522e_b.jpg', hdUrl: 'https://live.staticflickr.com/65535/52453878277_1791b3522e_b.jpg', width: 1024, height: 684, tags: 'trending diwali celebration lights festival', creator: 'Studio Curated' },
  { id: 'hd_tr_4', title: 'Emerald Lake Kayaks', category: 'trending', thumbUrl: SAMPLE_IMAGES.lake, hdUrl: SAMPLE_IMAGES.lake, width: 1080, height: 1440, tags: 'trending emerald lake travel adventure nature', creator: 'Studio Curated' },
  { id: 'hd_tr_5', title: 'Jaipur Rooftop Sunset', category: 'trending', thumbUrl: SAMPLE_IMAGES.jaipur, hdUrl: SAMPLE_IMAGES.jaipur, width: 1080, height: 1440, tags: 'trending jaipur rooftop india sunset architecture', creator: 'Studio Curated' },
  { id: 'hd_tr_6', title: 'Geodesic Night Domes', category: 'trending', thumbUrl: SAMPLE_IMAGES.domes, hdUrl: SAMPLE_IMAGES.domes, width: 1080, height: 1440, tags: 'trending night domes glow camp aesthetic', creator: 'Studio Curated' },

  // Bollywood
  { id: 'hd_bw_1', title: 'Royal Jaipur Palace Wind Wall', category: 'bollywood', thumbUrl: 'https://live.staticflickr.com/2553/4138800307_5df84904bd_b.jpg', hdUrl: 'https://live.staticflickr.com/2553/4138800307_5df84904bd_b.jpg', width: 683, height: 1024, tags: 'bollywood jaipur palace royal indian heritage', creator: 'Studio Curated' },
  { id: 'hd_bw_2', title: 'Holi Festival Color Splash', category: 'bollywood', thumbUrl: 'https://live.staticflickr.com/8702/16814206342_08efafe8b8_b.jpg', hdUrl: 'https://live.staticflickr.com/8702/16814206342_08efafe8b8_b.jpg', width: 1024, height: 576, tags: 'bollywood holi colors festival dance india', creator: 'Studio Curated' },
  { id: 'hd_bw_3', title: 'Indian Bridal Henna Art', category: 'bollywood', thumbUrl: 'https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvZnJoYW5kc19yaW5nX3dlZGRpbmdfaGVubmEtaW1hZ2Uta3liZGgyazkuanBn.jpg', hdUrl: 'https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvZnJoYW5kc19yaW5nX3dlZGRpbmdfaGVubmEtaW1hZ2Uta3liZGgyazkuanBn.jpg', width: 1024, height: 683, tags: 'bollywood wedding bride mehndi henna shaadi', creator: 'Studio Curated' },
  { id: 'hd_bw_4', title: 'Royal Wedding Mandap Lights', category: 'bollywood', thumbUrl: 'https://live.staticflickr.com/53/147902568_1cfca033f4_b.jpg', hdUrl: 'https://live.staticflickr.com/53/147902568_1cfca033f4_b.jpg', width: 681, height: 1024, tags: 'bollywood wedding couple shaadi traditional', creator: 'Studio Curated' },
  { id: 'hd_bw_5', title: 'Holi Gulal Vibes', category: 'bollywood', thumbUrl: 'https://live.staticflickr.com/2255/2357258340_0cc02eef3a_b.jpg', hdUrl: 'https://live.staticflickr.com/2255/2357258340_0cc02eef3a_b.jpg', width: 768, height: 1024, tags: 'bollywood holi celebration rang festival', creator: 'Studio Curated' },
  { id: 'hd_bw_6', title: 'Hawa Mahal Sunset Gate', category: 'bollywood', thumbUrl: 'https://live.staticflickr.com/3806/11339314785_9d0e039aba_b.jpg', hdUrl: 'https://live.staticflickr.com/3806/11339314785_9d0e039aba_b.jpg', width: 1024, height: 768, tags: 'bollywood palace rajasthan pink city cinematic', creator: 'Studio Curated' },

  // Hollywood
  { id: 'hd_hw_1', title: 'Paramount Cinema Marquee Night', category: 'hollywood', thumbUrl: 'https://live.staticflickr.com/2461/4090237207_7bf7a97112_b.jpg', hdUrl: 'https://live.staticflickr.com/2461/4090237207_7bf7a97112_b.jpg', width: 697, height: 1024, tags: 'hollywood cinema theater neon lights movie', creator: 'Studio Curated' },
  { id: 'hd_hw_2', title: 'Classic Hollywood Hills Sign', category: 'hollywood', thumbUrl: 'https://live.staticflickr.com/174/379823461_f1cf7abe41_b.jpg', hdUrl: 'https://live.staticflickr.com/174/379823461_f1cf7abe41_b.jpg', width: 1024, height: 752, tags: 'hollywood sign los angeles california cinema', creator: 'Studio Curated' },
  { id: 'hd_hw_3', title: 'Shinjuku Neon Night Street', category: 'hollywood', thumbUrl: 'https://live.staticflickr.com/3065/4563388587_5b6bf512b4_b.jpg', hdUrl: 'https://live.staticflickr.com/3065/4563388587_5b6bf512b4_b.jpg', width: 1024, height: 768, tags: 'hollywood neon night city cyber aesthetics', creator: 'Studio Curated' },
  { id: 'hd_hw_4', title: 'Retro Kino Neon Facade', category: 'hollywood', thumbUrl: 'https://live.staticflickr.com/3188/2635808731_7ebf0194ff_b.jpg', hdUrl: 'https://live.staticflickr.com/3188/2635808731_7ebf0194ff_b.jpg', width: 640, height: 960, tags: 'hollywood retro theater cinema movie', creator: 'Studio Curated' },
  { id: 'hd_hw_5', title: 'City Skyscrapers Twilight', category: 'hollywood', thumbUrl: 'https://live.staticflickr.com/65535/51506191092_f57ab78fba_b.jpg', hdUrl: 'https://live.staticflickr.com/65535/51506191092_f57ab78fba_b.jpg', width: 855, height: 1024, tags: 'hollywood skyline sunset cinema city', creator: 'Studio Curated' },
  { id: 'hd_hw_6', title: 'Cabot Vintage Theater Glow', category: 'hollywood', thumbUrl: 'https://live.staticflickr.com/2314/2144813923_86bc4bce75_b.jpg', hdUrl: 'https://live.staticflickr.com/2314/2144813923_86bc4bce75_b.jpg', width: 1024, height: 931, tags: 'hollywood marquee movie theater lights', creator: 'Studio Curated' },

  // Nature
  { id: 'hd_nt_1', title: 'Lower Emerald Waterfall Pools', category: 'nature', thumbUrl: 'https://live.staticflickr.com/7022/6745618395_ebf65e4a4d_b.jpg', hdUrl: 'https://live.staticflickr.com/7022/6745618395_ebf65e4a4d_b.jpg', width: 683, height: 1024, tags: 'nature waterfall emerald forest mountains', creator: 'Studio Curated' },
  { id: 'hd_nt_2', title: 'Skógafoss Mist Cascade', category: 'nature', thumbUrl: 'https://live.staticflickr.com/42/120426569_46e55892ca_b.jpg', hdUrl: 'https://live.staticflickr.com/42/120426569_46e55892ca_b.jpg', width: 1024, height: 715, tags: 'nature waterfall green mist scenic', creator: 'Studio Curated' },
  { id: 'hd_nt_3', title: 'Kerala Backwaters Reflection', category: 'nature', thumbUrl: 'https://live.staticflickr.com/3905/14291916140_abe27c8078_b.jpg', hdUrl: 'https://live.staticflickr.com/3905/14291916140_abe27c8078_b.jpg', width: 1024, height: 680, tags: 'nature kerala palm river calm india', creator: 'Studio Curated' },
  { id: 'hd_nt_4', title: 'Dawn Over Alpine Mountain Lake', category: 'nature', thumbUrl: 'https://live.staticflickr.com/4459/37504444722_f8220066f5_b.jpg', hdUrl: 'https://live.staticflickr.com/4459/37504444722_f8220066f5_b.jpg', width: 1024, height: 683, tags: 'nature mountain lake sunrise snow peaks', creator: 'Studio Curated' },
  { id: 'hd_nt_5', title: 'Sunset Over Cotton Castle', category: 'nature', thumbUrl: 'https://live.staticflickr.com/7008/6727612183_6c11a71408_b.jpg', hdUrl: 'https://live.staticflickr.com/7008/6727612183_6c11a71408_b.jpg', width: 768, height: 1024, tags: 'nature sunset sky golden hour clouds', creator: 'Studio Curated' },
  { id: 'hd_nt_6', title: 'Oregon Emerald Falls', category: 'nature', thumbUrl: 'https://live.staticflickr.com/7120/8152002975_abb73f776a_b.jpg', hdUrl: 'https://live.staticflickr.com/7120/8152002975_abb73f776a_b.jpg', width: 1024, height: 680, tags: 'nature forest river waterfall green', creator: 'Studio Curated' },

  // Love & Romantic
  { id: 'hd_lv_1', title: 'Golden Hour Sunset Silhouette', category: 'love', thumbUrl: 'https://live.staticflickr.com/8603/16543364449_91be023df4_b.jpg', hdUrl: 'https://live.staticflickr.com/8603/16543364449_91be023df4_b.jpg', width: 896, height: 1024, tags: 'love romantic couple sunset silhouette', creator: 'Studio Curated' },
  { id: 'hd_lv_2', title: 'Venice Sunset Couple', category: 'love', thumbUrl: 'https://live.staticflickr.com/3218/3091835530_bd2ea48c3b_b.jpg', hdUrl: 'https://live.staticflickr.com/3218/3091835530_bd2ea48c3b_b.jpg', width: 980, height: 1024, tags: 'love romantic couple ocean sunset', creator: 'Studio Curated' },
  { id: 'hd_lv_3', title: 'Beach Lovers Sunset Walk', category: 'love', thumbUrl: 'https://live.staticflickr.com/3223/2429793449_5a0ac7845c_b.jpg', hdUrl: 'https://live.staticflickr.com/3223/2429793449_5a0ac7845c_b.jpg', width: 768, height: 1024, tags: 'love romantic beach couple evening', creator: 'Studio Curated' },
  { id: 'hd_lv_4', title: 'Crimson Rose Raindrops', category: 'love', thumbUrl: 'https://live.staticflickr.com/5449/9386654836_d6fa9545c1_b.jpg', hdUrl: 'https://live.staticflickr.com/5449/9386654836_d6fa9545c1_b.jpg', width: 1024, height: 683, tags: 'love rose red flower drops romantic', creator: 'Studio Curated' },
  { id: 'hd_lv_5', title: 'Twilight Sea Horizon', category: 'love', thumbUrl: 'https://live.staticflickr.com/3881/15326311746_e075e06be1_b.jpg', hdUrl: 'https://live.staticflickr.com/3881/15326311746_e075e06be1_b.jpg', width: 1024, height: 683, tags: 'love romantic pink sky sea sunset', creator: 'Studio Curated' },
  { id: 'hd_lv_6', title: 'Ocean Shore Romantic Glow', category: 'love', thumbUrl: 'https://live.staticflickr.com/124/402680205_367492b0ac_b.jpg', hdUrl: 'https://live.staticflickr.com/124/402680205_367492b0ac_b.jpg', width: 1024, height: 1003, tags: 'love romantic sunset hearts golden', creator: 'Studio Curated' },

  // Shayari Backgrounds
  { id: 'hd_sh_1', title: 'Midnight Rainy City Lights', category: 'shayari', thumbUrl: 'https://live.staticflickr.com/65535/52070949011_fb07c4e140_b.jpg', hdUrl: 'https://live.staticflickr.com/65535/52070949011_fb07c4e140_b.jpg', width: 683, height: 1024, tags: 'shayari rain night sad mood poetic dark', creator: 'Studio Curated' },
  { id: 'hd_sh_2', title: 'Silver Ocean Moonlight', category: 'shayari', thumbUrl: 'https://live.staticflickr.com/2264/2370002868_5b1b10cc23_b.jpg', hdUrl: 'https://live.staticflickr.com/2264/2370002868_5b1b10cc23_b.jpg', width: 685, height: 1024, tags: 'shayari moon ocean night dark poetic', creator: 'Studio Curated' },
  { id: 'hd_sh_3', title: 'Velvet Rose Dew Drops', category: 'shayari', thumbUrl: 'https://live.staticflickr.com/5539/9384143813_eea5c471f1_b.jpg', hdUrl: 'https://live.staticflickr.com/5539/9384143813_eea5c471f1_b.jpg', width: 1024, height: 683, tags: 'shayari rose tears rain heartbreak status', creator: 'Studio Curated' },
  { id: 'hd_sh_4', title: 'Rainy Boulevard Reflections', category: 'shayari', thumbUrl: 'https://live.staticflickr.com/65535/52076755189_9e0056f314_b.jpg', hdUrl: 'https://live.staticflickr.com/65535/52076755189_9e0056f314_b.jpg', width: 1024, height: 682, tags: 'shayari rain street lights lonely aesthetic', creator: 'Studio Curated' },
  { id: 'hd_sh_5', title: 'Candlelight Evening Shadows', category: 'shayari', thumbUrl: 'https://live.staticflickr.com/5444/30803846520_0de937faff_b.jpg', hdUrl: 'https://live.staticflickr.com/5444/30803846520_0de937faff_b.jpg', width: 1024, height: 684, tags: 'shayari candle dark warm glow quote', creator: 'Studio Curated' },
  { id: 'hd_sh_6', title: 'Full Moon Shimmer Waves', category: 'shayari', thumbUrl: 'https://live.staticflickr.com/65535/52147609603_e6130a8165_b.jpg', hdUrl: 'https://live.staticflickr.com/65535/52147609603_e6130a8165_b.jpg', width: 1024, height: 755, tags: 'shayari moonlight sea calm deep', creator: 'Studio Curated' },

  // Cars & Bikes
  { id: 'hd_cb_1', title: 'Ducati Superbike Crimson', category: 'cars', thumbUrl: 'https://live.staticflickr.com/7152/6734046359_7a204798f5_b.jpg', hdUrl: 'https://live.staticflickr.com/7152/6734046359_7a204798f5_b.jpg', width: 681, height: 1024, tags: 'cars bikes ducati superbike motorcycle attitude', creator: 'Studio Curated' },
  { id: 'hd_cb_2', title: 'Ford Mustang Dark Stance', category: 'cars', thumbUrl: 'https://live.staticflickr.com/7555/15722794228_e2a18ff92e_b.jpg', hdUrl: 'https://live.staticflickr.com/7555/15722794228_e2a18ff92e_b.jpg', width: 1024, height: 682, tags: 'cars mustang sports supercar muscle', creator: 'Studio Curated' },
  { id: 'hd_cb_3', title: 'Lamborghini & Ferrari Lineup', category: 'cars', thumbUrl: 'https://live.staticflickr.com/114/270196903_b7f7ea483f_b.jpg', hdUrl: 'https://live.staticflickr.com/114/270196903_b7f7ea483f_b.jpg', width: 1024, height: 768, tags: 'cars lamborghini ferrari luxury supercar', creator: 'Studio Curated' },
  { id: 'hd_cb_4', title: 'Ducati Track Edition', category: 'cars', thumbUrl: 'https://live.staticflickr.com/7027/13994421164_53dc573446_b.jpg', hdUrl: 'https://live.staticflickr.com/7027/13994421164_53dc573446_b.jpg', width: 1024, height: 686, tags: 'cars bikes racing superbike speed', creator: 'Studio Curated' },
  { id: 'hd_cb_5', title: 'Custom Forged Supercar Rim', category: 'cars', thumbUrl: 'https://live.staticflickr.com/4184/34541748942_f2b774e45d_b.jpg', hdUrl: 'https://live.staticflickr.com/4184/34541748942_f2b774e45d_b.jpg', width: 1024, height: 1024, tags: 'cars luxury rim wheel drift night', creator: 'Studio Curated' },
  { id: 'hd_cb_6', title: 'Ducati Street Legend', category: 'cars', thumbUrl: 'https://live.staticflickr.com/2309/4513848263_8d0ab3a2aa_b.jpg', hdUrl: 'https://live.staticflickr.com/2309/4513848263_8d0ab3a2aa_b.jpg', width: 1024, height: 681, tags: 'cars bikes red ducati rider', creator: 'Studio Curated' },

  // Devotional
  { id: 'hd_dv_1', title: 'Varanasi Ganga Aarti Glow', category: 'devotional', thumbUrl: 'https://live.staticflickr.com/4039/4239534791_dc13c4f76b_b.jpg', hdUrl: 'https://live.staticflickr.com/4039/4239534791_dc13c4f76b_b.jpg', width: 683, height: 1024, tags: 'devotional varanasi ganga aarti kashi bhakti', creator: 'Studio Curated' },
  { id: 'hd_dv_2', title: 'Golden Temple Night Reflection', category: 'devotional', thumbUrl: 'https://live.staticflickr.com/7493/15040002973_d232e78077_b.jpg', hdUrl: 'https://live.staticflickr.com/7493/15040002973_d232e78077_b.jpg', width: 1024, height: 742, tags: 'devotional golden temple amritsar diwali prayer', creator: 'Studio Curated' },
  { id: 'hd_dv_3', title: 'Sacred Temple Oil Diyas', category: 'devotional', thumbUrl: 'https://live.staticflickr.com/3705/9155805869_5765782f2d_b.jpg', hdUrl: 'https://live.staticflickr.com/3705/9155805869_5765782f2d_b.jpg', width: 1024, height: 683, tags: 'devotional diya lamp mandir pooja spiritual', creator: 'Studio Curated' },
  { id: 'hd_dv_4', title: 'Varanasi Evening Aarti Flames', category: 'devotional', thumbUrl: 'https://live.staticflickr.com/6091/6299989162_15262e75b6_b.jpg', hdUrl: 'https://live.staticflickr.com/6091/6299989162_15262e75b6_b.jpg', width: 1024, height: 683, tags: 'devotional varanasi ghat ganga river prayer', creator: 'Studio Curated' },
  { id: 'hd_dv_5', title: 'Amritsar Harmandir Sahib Gold', category: 'devotional', thumbUrl: 'https://live.staticflickr.com/7453/10100845753_f5bc7165df_b.jpg', hdUrl: 'https://live.staticflickr.com/7453/10100845753_f5bc7165df_b.jpg', width: 1024, height: 683, tags: 'devotional temple gold peace india', creator: 'Studio Curated' },
  { id: 'hd_dv_6', title: 'Festive Golden Diyas', category: 'devotional', thumbUrl: 'https://live.staticflickr.com/3292/2974598891_268dbb8935_b.jpg', hdUrl: 'https://live.staticflickr.com/3292/2974598891_268dbb8935_b.jpg', width: 1024, height: 726, tags: 'devotional diya lights diwali worship', creator: 'Studio Curated' },
];

export function normalizePhotoUrlKey(rawUrl: string): string {
  const clean = String(rawUrl || '').trim().toLowerCase().split('?')[0].split('#')[0];
  if (!clean) return '';
  if (clean.includes('live.staticflickr.com')) {
    return clean.replace(/_[a-z0-9]+\.(jpg|jpeg|png|webp)$/i, '.$1');
  }
  if (clean.includes('upload.wikimedia.org')) {
    const filePart = clean.split('/').pop() || clean;
    return `wm:${filePart.replace(/^\d+px-/, '')}`;
  }
  return clean;
}

const CUSTOM_SEARCH_MODIFIERS = [
  '',
  'photography',
  'sunset',
  'night',
  'landscape',
  'india',
  'aesthetic',
  'lights',
  'portrait',
  'travel',
  'sky',
  'street',
  'nature',
  'golden',
  'art',
  'morning',
  'festival',
  'city',
  'color',
  'dark',
  'river',
  'mountain',
  'clouds',
  'vintage',
  'glow',
  'architecture',
  'culture',
  'hd',
  'scenic',
  'horizon',
];

function buildSearchTermPool(category: PhotoCategoryId, cleanQ: string): string[] {
  const catMeta = PHOTO_CATEGORIES.find((c) => c.id === category) || PHOTO_CATEGORIES[0];
  if (!cleanQ) {
    return catMeta.searchTerms;
  }
  const baseTerms = CUSTOM_SEARCH_MODIFIERS.map((mod) => (mod ? `${cleanQ} ${mod}` : cleanQ));
  const extraCombos = [
    `${cleanQ} reflection`,
    `${cleanQ} rain`,
    `${cleanQ} flowers`,
    `${cleanQ} cinema`,
    `${cleanQ} wallpaper`,
    `${cleanQ} celebration`,
    `${cleanQ} sunrise`,
    `${cleanQ} ocean`,
    `${cleanQ} forest`,
    `${cleanQ} heritage`,
  ];
  return [...baseTerms, ...extraCombos];
}

export function getCuratedPhotosForQuery(
  category: PhotoCategoryId,
  query: string
): HdPhotoItem[] {
  const cleanQ = query.trim().toLowerCase();
  if (!cleanQ) {
    if (category === 'trending') {
      const rest = CURATED_HD_PHOTOS.filter((p) => p.category !== 'trending');
      const trendingFirst = CURATED_HD_PHOTOS.filter((p) => p.category === 'trending');
      return [...trendingFirst, ...rest.slice(0, 6)];
    }
    return CURATED_HD_PHOTOS.filter((p) => p.category === category);
  }
  const tokens = cleanQ.split(/\s+/).filter(Boolean);
  return CURATED_HD_PHOTOS.filter((p) => {
    const hay = `${p.title} ${p.tags} ${p.category}`.toLowerCase();
    return tokens.every((tk) => hay.includes(tk));
  });
}

function isUsablePhotoUrl(rawUrl: string, title = ''): boolean {
  if (!rawUrl || !rawUrl.startsWith('https://')) return false;
  if (/\.(svg|tiff?|pdf|djvu|ogv|webm|gif)(\?|$)/i.test(rawUrl)) return false;
  if (/lego|diagram|chart|map_of_|flag_of_|coat_of_arms|logo|icon|emblem|signature/i.test(`${title} ${rawUrl}`)) {
    return false;
  }
  return (
    rawUrl.includes('live.staticflickr.com') ||
    rawUrl.includes('images.rawpixel.com') ||
    rawUrl.includes('upload.wikimedia.org') ||
    rawUrl.includes('images.unsplash.com') ||
    rawUrl.includes('cdn.stocksnap.io')
  );
}

async function queryOpenversePhotos(
  searchQuery: string,
  pageNum: number,
  pageSize: number,
  category: PhotoCategoryId
): Promise<{ items: HdPhotoItem[]; hasNext: boolean }> {
  const out: HdPhotoItem[] = [];
  let hasNext = false;
  const safePageSize = Math.max(1, Math.min(20, pageSize));
  try {
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
      searchQuery
    )}&page=${pageNum}&page_size=${safePageSize}&mature=false`;
    const resp = await fetch(url, { signal: controller.signal });
    window.clearTimeout(tid);
    if (resp.ok) {
      const json = await resp.json();
      const results = Array.isArray(json?.results) ? json.results : [];
      const pageCount = Number(json?.page_count) || 10;
      hasNext = results.length > 0 && pageNum < Math.min(pageCount, 12);
      results.forEach((item: Record<string, unknown>, idx: number) => {
        const rawUrl = String(item.url || '');
        const rawTitle = String(item.title || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (!isUsablePhotoUrl(rawUrl, rawTitle)) return;
        const w = Number(item.width) || 1024;
        const h = Number(item.height) || 1024;
        if (w < 400) return;
        out.push({
          id: `ov_${String(item.id || `${pageNum}_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16)}`,
          title: rawTitle ? rawTitle.slice(0, 48) : `${searchQuery} HD`,
          category,
          thumbUrl: rawUrl,
          hdUrl: rawUrl,
          width: w,
          height: h,
          tags: `${category} ${searchQuery} ${rawTitle}`.toLowerCase(),
          creator: typeof item.creator === 'string' && item.creator ? item.creator : 'Openverse HD',
        });
      });
    }
  } catch {
    // Graceful fallback to companion sources
  }
  return { items: out, hasNext };
}

async function queryWikimediaPhotos(
  searchQuery: string,
  offset: number,
  limit: number,
  category: PhotoCategoryId
): Promise<{ items: HdPhotoItem[]; nextOffset: number }> {
  const out: HdPhotoItem[] = [];
  let nextOffset = offset + limit;
  try {
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      `filetype:bitmap ${searchQuery}`
    )}&gsrnamespace=6&gsrlimit=${limit}&gsroffset=${offset}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=720&format=json&origin=*`;
    const resp = await fetch(url, { signal: controller.signal });
    window.clearTimeout(tid);
    if (resp.ok) {
      const json = await resp.json();
      if (json?.continue?.gsroffset !== undefined) {
        nextOffset = Number(json.continue.gsroffset) || nextOffset;
      }
      const pages = json?.query?.pages ? Object.values(json.query.pages as Record<string, unknown>) : [];
      pages.forEach((pgRaw) => {
        const pg = pgRaw as {
          pageid?: number;
          title?: string;
          imageinfo?: { url?: string; thumburl?: string; width?: number; height?: number; mime?: string }[];
        };
        const info = pg.imageinfo?.[0];
        if (!info?.url || !/^image\/(jpeg|jpg|png|webp)$/i.test(info.mime || '')) return;
        const rawTitle = String(pg.title || '')
          .replace(/^File:/i, '')
          .replace(/\.[a-z0-9]+$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        if (!isUsablePhotoUrl(info.url, rawTitle)) return;
        if ((info.width || 0) < 420) return;
        out.push({
          id: `wm_${pg.pageid || Math.random().toString(36).slice(2, 10)}`,
          title: rawTitle ? rawTitle.slice(0, 48) : `${searchQuery} Photo`,
          category,
          thumbUrl: info.thumburl || info.url,
          hdUrl: info.url,
          width: Number(info.width) || 1080,
          height: Number(info.height) || 1080,
          tags: `${category} ${searchQuery} ${rawTitle}`.toLowerCase(),
          creator: 'Wikimedia Commons',
        });
      });
    }
  } catch {
    // Graceful skip if Wikimedia CirrusSearch is busy
  }
  return { items: out, nextOffset };
}

async function queryWikipediaPageImages(
  searchQuery: string,
  offset: number,
  limit: number,
  category: PhotoCategoryId
): Promise<{ items: HdPhotoItem[]; nextOffset: number }> {
  const out: HdPhotoItem[] = [];
  let nextOffset = offset + limit;
  try {
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 4500);
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      searchQuery
    )}&gsrlimit=${limit}&gsroffset=${offset}&prop=pageimages&piprop=thumbnail|original&pithumbsize=720&format=json&origin=*`;
    const resp = await fetch(url, { signal: controller.signal });
    window.clearTimeout(tid);
    if (resp.ok) {
      const json = await resp.json();
      if (json?.continue?.gsroffset !== undefined) {
        nextOffset = Number(json.continue.gsroffset) || nextOffset;
      }
      const pages = json?.query?.pages ? Object.values(json.query.pages as Record<string, unknown>) : [];
      pages.forEach((pgRaw) => {
        const pg = pgRaw as {
          pageid?: number;
          title?: string;
          thumbnail?: { source?: string; width?: number; height?: number };
          original?: { source?: string; width?: number; height?: number };
        };
        const hdUrl = pg.original?.source || pg.thumbnail?.source || '';
        const thumbUrl = pg.thumbnail?.source || hdUrl;
        const title = String(pg.title || '').trim();
        if (!isUsablePhotoUrl(hdUrl, title)) return;
        const w = Number(pg.original?.width || pg.thumbnail?.width || 900);
        const h = Number(pg.original?.height || pg.thumbnail?.height || 900);
        if (w < 360) return;
        out.push({
          id: `wp_${pg.pageid || Math.random().toString(36).slice(2, 10)}`,
          title: title.slice(0, 48) || `${searchQuery} Photo`,
          category,
          thumbUrl,
          hdUrl,
          width: w,
          height: h,
          tags: `${category} ${searchQuery} ${title}`.toLowerCase(),
          creator: 'Wikipedia Media',
        });
      });
    }
  } catch {
    // Graceful skip
  }
  return { items: out, nextOffset };
}

export async function fetchHdPhotosBatch(
  category: PhotoCategoryId,
  query: string,
  page: number,
  pageSize = 24,
  seenUrlKeys?: Set<string>,
  cursor?: HdPhotoFetchCursor
): Promise<{ items: HdPhotoItem[]; hasMore: boolean; nextCursor: HdPhotoFetchCursor }> {
  const cleanQ = query.trim();
  const termPool = buildSearchTermPool(category, cleanQ);
  const localSeen = seenUrlKeys || new Set<string>();
  const cur: HdPhotoFetchCursor = cursor
    ? { ...cursor }
    : { termIdx: 0, ovPage: 1, wmOffset: 0, wpOffset: 0 };

  const collected: HdPhotoItem[] = [];
  const pushUnique = (list: HdPhotoItem[]) => {
    for (let i = 0; i < list.length; i += 1) {
      const ph = list[i];
      const key = normalizePhotoUrlKey(ph.hdUrl);
      if (!key || localSeen.has(key)) continue;
      localSeen.add(key);
      collected.push(ph);
    }
  };

  if (page === 1) {
    pushUnique(getCuratedPhotosForQuery(category, cleanQ));
  }

  // Up to 3 multi-source fetch hops so every scroll batch yields fresh, non-repeating HD photos
  for (let hop = 0; hop < 3 && collected.length < pageSize; hop += 1) {
    const activeTerm = termPool[cur.termIdx % termPool.length];
    const [ovRes, wmRes, wpRes] = await Promise.all([
      queryOpenversePhotos(activeTerm, cur.ovPage, 20, category),
      queryWikimediaPhotos(activeTerm, cur.wmOffset, 20, category),
      hop === 0 && cur.ovPage <= 2
        ? queryWikipediaPageImages(activeTerm, cur.wpOffset, 15, category)
        : Promise.resolve({ items: [], nextOffset: cur.wpOffset }),
    ]);

    pushUnique(ovRes.items);
    pushUnique(wmRes.items);
    pushUnique(wpRes.items);

    cur.wmOffset = wmRes.nextOffset;
    cur.wpOffset = wpRes.nextOffset;

    if (ovRes.hasNext && cur.ovPage < 10) {
      cur.ovPage += 1;
    } else {
      cur.termIdx += 1;
      cur.ovPage = 1;
      cur.wmOffset = 0;
      cur.wpOffset = 0;
    }
  }

  return {
    items: collected,
    hasMore: cur.termIdx < termPool.length * 40,
    nextCursor: cur,
  };
}

export const TRANSITIONS: { id: TransitionId; label: string }[] = [
  { id: 'cut', label: 'Cut' },
  { id: 'dissolve', label: 'Dissolve' },
  { id: 'slide', label: 'Slide' },
  { id: 'flash', label: 'Flash' },
];

export const COLOR_FILTERS: { id: FilterId; label: string; cssFilter: string }[] = [
  { id: 'original', label: 'Original', cssFilter: '' },
  { id: 'warm', label: 'Warm', cssFilter: 'sepia(0.28) saturate(1.25) hue-rotate(-8deg)' },
  { id: 'vintage', label: 'Vintage', cssFilter: 'sepia(0.45) contrast(0.92) brightness(0.96)' },
  { id: 'cinematic', label: 'Cinematic', cssFilter: 'contrast(1.18) saturate(1.15) hue-rotate(8deg)' },
  { id: 'bw', label: 'B&W', cssFilter: 'grayscale(1) contrast(1.15)' },
];

export function formatTime(sec: number): string {
  const clamped = Math.max(0, sec || 0);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped % 1) * 10);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}.${tenths}`;
}

export function formatRulerTick(sec: number): string {
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function hsvToHex(h: number, s: number, v: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const val = Math.max(0, Math.min(1, v));
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) {
    r1 = c; g1 = x; b1 = 0;
  } else if (hue < 120) {
    r1 = x; g1 = c; b1 = 0;
  } else if (hue < 180) {
    r1 = 0; g1 = c; b1 = x;
  } else if (hue < 240) {
    r1 = 0; g1 = x; b1 = c;
  } else if (hue < 300) {
    r1 = x; g1 = 0; b1 = c;
  } else {
    r1 = c; g1 = 0; b1 = x;
  }
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

export function hexToRgba(hex: string, alpha = 1): string {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 8) {
    const r = parseInt(clean.slice(0, 2), 16) || 0;
    const g = parseInt(clean.slice(2, 4), 16) || 0;
    const b = parseInt(clean.slice(4, 6), 16) || 0;
    const a = (parseInt(clean.slice(6, 8), 16) || 255) / 255;
    return `rgba(${r}, ${g}, ${b}, ${Number((a * alpha).toFixed(2))})`;
  }
  const norm = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(norm.slice(0, 2), 16) || 0;
  const g = parseInt(norm.slice(2, 4), 16) || 0;
  const b = parseInt(norm.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Number(Math.max(0, Math.min(1, alpha)).toFixed(2))})`;
}

export function parseColorToHsva(colorStr: string): { h: number; s: number; v: number; a: number; hex: string } {
  if (!colorStr) return { h: 350, s: 0.77, v: 1, a: 1, hex: '#FF3B5C' };
  let r = 255;
  let g = 59;
  let b = 92;
  let a = 1;
  if (colorStr.startsWith('rgba') || colorStr.startsWith('rgb')) {
    const nums = colorStr.match(/[\d.]+/g);
    if (nums && nums.length >= 3) {
      r = Math.min(255, Number(nums[0]));
      g = Math.min(255, Number(nums[1]));
      b = Math.min(255, Number(nums[2]));
      if (nums[3] !== undefined) a = Math.max(0, Math.min(1, Number(nums[3])));
    }
  } else {
    const clean = colorStr.replace('#', '').trim();
    const norm = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6).padEnd(6, '0');
    r = parseInt(norm.slice(0, 2), 16) || 0;
    g = parseInt(norm.slice(2, 4), 16) || 0;
    b = parseInt(norm.slice(4, 6), 16) || 0;
    if (clean.length === 8) {
      a = Math.max(0, Math.min(1, (parseInt(clean.slice(6, 8), 16) || 255) / 255));
    }
  }
  const rN = r / 255;
  const gN = g / 255;
  const bN = b / 255;
  const max = Math.max(rN, gN, bN);
  const min = Math.min(rN, gN, bN);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rN) h = ((gN - bN) / d) % 6;
    else if (max === gN) h = (bN - rN) / d + 2;
    else h = (rN - gN) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0').toUpperCase();
  return { h, s, v, a, hex: `#${toHex(r)}${toHex(g)}${toHex(b)}` };
}

export type StickerDrawerMode = 'gifs' | 'stickers' | '3d';

export interface GiphyMediaItem {
  id: string;
  title: string;
  previewUrl: string;
  originalUrl: string;
}

export interface StickerBottomPack {
  id: string;
  emoji: string;
  query: string;
  label: string;
  emojiCat: StickerCategoryId;
}

export const STICKER_BOTTOM_PACKS: StickerBottomPack[] = [
  { id: 'trending', emoji: '🔥', query: 'trending', label: 'Trending', emojiCat: 'trending' },
  { id: 'love', emoji: '❤️', query: 'love', label: 'Love', emojiCat: 'love' },
  { id: 'like', emoji: '👍', query: 'like', label: 'Like & Follow', emojiCat: 'badges' },
  { id: 'subscribe', emoji: '🔔', query: 'subscribe', label: 'Subscribe', emojiCat: 'badges' },
  { id: 'birthday', emoji: '🎂', query: 'birthday', label: 'Birthday', emojiCat: 'desi' },
  { id: 'namaste', emoji: '🙏', query: 'namaste', label: 'Namaste', emojiCat: 'desi' },
  { id: 'laughing', emoji: '😂', query: 'laughing', label: 'Funny', emojiCat: 'laughing' },
  { id: 'sad', emoji: '🥺', query: 'sad', label: 'Sad', emojiCat: 'sad' },
];

export interface Animated3DEmojiItem {
  code: string;
  emoji: string;
  label: string;
  category: Exclude<StickerCategoryId, 'all'>;
  url: string;
}

const RAW_ANIMATED_3D_EMOJIS: Array<{
  code: string;
  emoji: string;
  label: string;
  category: Exclude<StickerCategoryId, 'all'>;
}> = [
  { code: '1f525', emoji: '🔥', label: 'fire aag hot trending viral lit', category: 'trending' },
  { code: '1f496', emoji: '💖', label: 'sparkling heart love pyar follow like', category: 'love' },
  { code: '1f44d', emoji: '👍', label: 'thumbs up like follow ok mast support', category: 'badges' },
  { code: '1f514', emoji: '🔔', label: 'bell subscribe follow notification alert', category: 'badges' },
  { code: '1f64f', emoji: '🙏', label: 'namaste pray please desi thank you welcome', category: 'desi' },
  { code: '1f382', emoji: '🎂', label: 'birthday cake happy birthday party wish', category: 'desi' },
  { code: '1f973', emoji: '🥳', label: 'party celebrate birthday happy jashn', category: 'laughing' },
  { code: '1f602', emoji: '😂', label: 'laughing lol tears joy funny hasi', category: 'laughing' },
  { code: '1f923', emoji: '🤣', label: 'rofl laughing haha meme', category: 'laughing' },
  { code: '1f60d', emoji: '😍', label: 'heart eyes love pyar cute like', category: 'love' },
  { code: '1f970', emoji: '🥰', label: 'smiling hearts love pyar cute follow', category: 'love' },
  { code: '2764_fe0f', emoji: '❤️', label: 'red heart love pyar dil like follow', category: 'love' },
  { code: '1f497', emoji: '💗', label: 'growing heart love like follow', category: 'love' },
  { code: '1f618', emoji: '😘', label: 'kiss love heart pyar', category: 'love' },
  { code: '1f97a', emoji: '🥺', label: 'pleading puppy eyes sad cute follow', category: 'sad' },
  { code: '1f62d', emoji: '😭', label: 'crying sad rona aansu', category: 'sad' },
  { code: '1f494', emoji: '💔', label: 'broken heart sad tuta dil', category: 'sad' },
  { code: '1f381', emoji: '🎁', label: 'gift present birthday surprise', category: 'desi' },
  { code: '1f389', emoji: '🎉', label: 'party popper celebration birthday mubarak', category: 'desi' },
  { code: '1f38a', emoji: '🎊', label: 'confetti ball party birthday celebration', category: 'desi' },
  { code: '1f44f', emoji: '👏', label: 'clap taali bravo subscribe like', category: 'badges' },
  { code: '1f921', emoji: '🤡', label: 'clown meme joker funny', category: 'meme' },
  { code: '1f480', emoji: '💀', label: 'skull dead meme lol bro', category: 'meme' },
  { code: '1f60e', emoji: '😎', label: 'cool sunglasses swag attitude', category: 'meme' },
  { code: '1f92f', emoji: '🤯', label: 'mind blown meme shocked wow', category: 'meme' },
  { code: '1f631', emoji: '😱', label: 'scream shocked omg meme', category: 'meme' },
  { code: '1f914', emoji: '🤔', label: 'thinking hmm sus meme', category: 'meme' },
  { code: '1f644', emoji: '🙄', label: 'eye roll attitude meme', category: 'meme' },
  { code: '1f608', emoji: '😈', label: 'devil attitude naughty meme', category: 'meme' },
  { code: '1f47b', emoji: '👻', label: 'ghost boo meme funny', category: 'meme' },
  { code: '1f47d', emoji: '👽', label: 'alien ufo meme funny', category: 'trending' },
  { code: '1f916', emoji: '🤖', label: 'robot tech meme', category: 'trending' },
  { code: '1f4aa', emoji: '💪', label: 'muscle power gym strong', category: 'trending' },
  { code: '1f338', emoji: '🌸', label: 'cherry blossom flower phool aesthetic', category: 'nature' },
  { code: '1f339', emoji: '🌹', label: 'rose gulab flower love', category: 'nature' },
  { code: '1f98b', emoji: '🦋', label: 'butterfly titli aesthetic nature', category: 'nature' },
  { code: '2728', emoji: '✨', label: 'sparkles chamak magic glow', category: 'trending' },
  { code: '1f4af', emoji: '💯', label: '100 hundred viral score fire', category: 'trending' },
  { code: '1f622', emoji: '😢', label: 'cry tear sad dukhi', category: 'sad' },
  { code: '1f614', emoji: '😔', label: 'pensive udas sad', category: 'sad' },
  { code: '1f972', emoji: '🥲', label: 'smiling tear bittersweet sad', category: 'sad' },
  { code: '1f92a', emoji: '🤪', label: 'zany goofy crazy laughing', category: 'laughing' },
  { code: '1f606', emoji: '😆', label: 'grinning laughing xd', category: 'laughing' },
  { code: '1f440', emoji: '👀', label: 'eyes sus look meme follow', category: 'meme' },
  { code: '1f680', emoji: '🚀', label: 'rocket trending viral launch subscribe', category: 'trending' },
  { code: '1f4a5', emoji: '💥', label: 'boom collision dhamaka fire', category: 'trending' },
  { code: '1f451', emoji: '👑', label: 'crown king royal taj', category: 'trending' },
  { code: '1f31f', emoji: '🌟', label: 'glowing star sitara like', category: 'nature' },
  { code: '1f308', emoji: '🌈', label: 'rainbow aesthetic sky', category: 'nature' },
];

export const ANIMATED_3D_EMOJIS: Animated3DEmojiItem[] = RAW_ANIMATED_3D_EMOJIS.map((item) => ({
  ...item,
  url: `https://fonts.gstatic.com/s/e/notoemoji/latest/${item.code}/512.webp`,
}));

export function getMatchingAnimated3DEmojis(query: string): GiphyMediaItem[] {
  const clean = (query || '').trim().toLowerCase();
  const isDefault = !clean || clean === 'trending';
  const tokens = clean.split(/\s+/).filter(Boolean);
  const pool = isDefault
    ? ANIMATED_3D_EMOJIS
    : ANIMATED_3D_EMOJIS.filter((item) => {
        const hay = `${item.label} ${item.category} ${item.emoji}`.toLowerCase();
        return tokens.some((tok) => hay.includes(tok));
      });
  return pool.map((item) => ({
    id: `noto_${item.code}`,
    title: item.label.split(' ')[0] || 'Sticker',
    previewUrl: item.url,
    originalUrl: item.url,
  }));
}

async function query7TvAnimatedEmotes(
  searchQuery: string,
  page: number,
  limit: number,
  animatedOnly: boolean
): Promise<{ items: GiphyMediaItem[]; count: number }> {
  const gql = `query SearchStickers($q: String!, $limit: Int!, $page: Int!, $filter: EmoteSearchFilter) {
    emotes(query: $q, limit: $limit, page: $page, sort: { value: "popularity", order: DESCENDING }, filter: $filter) {
      count
      items {
        id
        name
        animated
        host {
          url
          files {
            name
            format
          }
        }
      }
    }
  }`;
  const res = await fetch('https://7tv.io/v3/gql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: gql,
      variables: {
        q: searchQuery,
        limit,
        page,
        filter: animatedOnly ? { animated: true } : {},
      },
    }),
  });
  if (!res.ok) throw new Error(`7TV ${res.status}`);
  const json = await res.json();
  const emotesData = json?.data?.emotes;
  const rows = Array.isArray(emotesData?.items) ? emotesData.items : [];
  const totalCount = typeof emotesData?.count === 'number' ? emotesData.count : rows.length;

  const items: GiphyMediaItem[] = rows
    .map((item: any, idx: number) => {
      const rawHost = typeof item?.host?.url === 'string' ? item.host.url : '';
      if (!rawHost) return null;
      const base = rawHost.startsWith('//') ? `https:${rawHost}` : rawHost;
      const files: Array<{ name?: string; format?: string }> = Array.isArray(item?.host?.files)
        ? item.host.files
        : [];
      const hasFile = (fileName: string) => files.some((f) => f?.name === fileName);
      const previewFile = hasFile('2x.webp')
        ? '2x.webp'
        : hasFile('2x.gif')
        ? '2x.gif'
        : hasFile('1x.webp')
        ? '1x.webp'
        : '2x.webp';
      const originalFile = hasFile('3x.webp')
        ? '3x.webp'
        : hasFile('2x.gif')
        ? '2x.gif'
        : hasFile('4x.webp')
        ? '4x.webp'
        : previewFile;
      return {
        id: `stv_${item.id || idx}_p${page}_${idx}`,
        title: typeof item?.name === 'string' && item.name ? item.name : 'Sticker',
        previewUrl: `${base}/${previewFile}`,
        originalUrl: `${base}/${originalFile}`,
      };
    })
    .filter(Boolean) as GiphyMediaItem[];

  return { items, count: totalCount };
}

export async function fetchTenorMedia(
  mode: 'gifs' | 'stickers',
  query: string,
  pos = '',
  limit = 120
): Promise<{ items: GiphyMediaItem[]; nextPos: string; hasMore: boolean; offlineFallback: boolean }> {
  const cleanQuery = (query || 'trending').trim().toLowerCase();
  const page = Math.max(1, Number(pos) || 1);
  const PACKS: Record<string, string[]> = {
    trending: ['1f525','1f496','1f44d','1f514','1f64f','1f382','1f973','1f60a','1f60d','1f929','1f60e','1f4af','1f451','2728','1f389','1f680','1f4aa','1f3c6','1f31f','1f4ab','1f918','1f44f','1f64c','1f49e','1f495','1f493','1f497','1f498','1f49d','1f970','1f618','1f602','1f923','1f607','1f979','1f63b','1f339','1f33a','1f33b','1f338','1f33c','1f337','1f98b','1f308','2600-fe0f','1f319','2b50','1f3b5','1f3b6','1f3a4','1f3ac','1f4f8','1f48e','1f4b0','1f381','1f388','1f38a','1f942','1f370','1f355','1f354','2615','1f9cb','1f36d','1f36b','1f353','1f96d','1f349','1f34a','1f34b','1f352','1f351','1f34d','1f95d','1f336-fe0f','1f386','1f387','1f9e8','1fa94','1f54a-fe0f','1f985','1f981','1f405','1f418','1f99a','1f42c','1f436','1f431','1f43c','1f428','1f98a','1f984','1f30d','1f3d4-fe0f','1f3d6-fe0f','1f697','1f3cd-fe0f','2708-fe0f','1f6f8','1f3ae','1f3af','1f3b2','1f9e9','1f52e','1fa84'],
    love: ['2764-fe0f','1f496','1f497','1f493','1f49e','1f495','1f498','1f49d','1f49f','2763-fe0f','1f48b','1f970','1f60d','1f618','1f61a','1f619','1f617','1f63b','1f46b','1f491','1f48d','1f490','1f339','1f33a','1f337','1f338','1f940','1f48c','1f380','1f9f8','1f36b','1f353','1f352','1f351','1f377','1f942','2728','1f31f','1f4ab','1f319','1f308','1f98b','1f54a-fe0f','1f979','1f60a','263a-fe0f','1f917','1f440','1f97a','1f648','1f649','1f64a','1f483','1f57a','1f3b6','1f3b5','1f451','1f48e','1f381','1f388','1f389','1f38a','1f525','1f4af','2665-fe0f','1f9e1','1f49b','1f49a','1f499','1f49c','1f90e','1f5a4','1f90d','1fa77','1fa75','1fa76','1f494','2764-fe0f-200d-1f525','2764-fe0f-200d-1fa79','1f91e','1faf6','1f44c','1f90c','1f91d','1f64f','1f31e','1f305','1f304','1f307','1f303','1f30c','1f320','1fa90','2601-fe0f','26c5','1f334','1f335','1f33f','1f340','1f341','1f342','1f343'],
    like: ['1f44d','1f44f','1f64c','1f44c','1f90c','1f91f','1f918','270c-fe0f','1f91e','1faf6','1f44a','270a','1f91b','1f91c','1f4aa','1f64f','1f91d','1f44b','1f91a','1f590-fe0f','270b','1f596','1f446','1f447','1f448','1f449','261d-fe0f','1f440','1f525','1f4af','2728','1f31f','1f4ab','2b50','1f3c6','1f947','1f948','1f949','1f396-fe0f','1f3c5','1f451','1f48e','1f680','1f3af','2705','2611-fe0f','1f4a5','1f4a2','1f4ac','1f4ad','1f5e8-fe0f','1f4e2','1f4e3','1f514','1f4f2','1f4f1','1f4bb','1f3a5','1f4f9','1f4f8','1f4fd-fe0f','1f3ac','1f3a4','1f3a7','1f3b5','1f3b6','1f60e','1f929','1f60a','1f601','1f604','1f603','1f600','1f973','1f389','1f38a','1f388','1f381','1f4b0','1f4b8','1f4b5','1f4c8','1f4ca','1f51d','1f51c','1f51b','1f51a','1f519','27a1-fe0f','2b06-fe0f','2197-fe0f','1f504','1f501','1f502','1f53a','1f53c','23eb','1f537','1f536','1f7e2','1f7e1','1f7e0','1f534'],
    subscribe: ['1f514','1f515','1f4e2','1f4e3','1f4fa','1f4f9','1f3a5','1f3ac','1f4fd-fe0f','1f4f8','1f4f7','1f4f1','1f4f2','1f4bb','1f5a5-fe0f','2328-fe0f','1f5b1-fe0f','1f3a4','1f3a7','1f3b5','1f3b6','1f3b9','1f3b8','1f941','1f449','1f448','1f446','1f447','1f44d','1f44f','1f64c','1f64f','2764-fe0f','1f496','1f525','1f4af','2728','1f31f','2b50','1f4ab','1f680','1f3af','1f3c6','1f451','1f48e','1f389','1f38a','1f388','1f381','1f973','1f60e','1f929','1f60a','1f604','1f4ac','1f5e8-fe0f','1f4ad','1f4a5','26a1','1f50a','1f509','1f508','1f507','1f4fb','1f4f0','1f4d6','1f4da','1f4dd','270f-fe0f','1f58a-fe0f','1f4cc','1f4cd','1f4ce','1f517','1f510','1f511','1f6e1-fe0f','2705','2714-fe0f','274c','2757','2753','203c-fe0f','2049-fe0f','1f195','1f199','1f192','1f193','1f197','1f198','1f51d','1f51b','1f51c','1f534','1f7e2','1f535','1f7e1','1f7e3','1f7e0','26aa','26ab','1f536','1f537']
  };
  let codes = PACKS.trending;
  if (cleanQuery.includes('love') || cleanQuery.includes('heart') || cleanQuery.includes('pyar')) codes = PACKS.love;
  else if (cleanQuery.includes('like') || cleanQuery.includes('follow')) codes = PACKS.like;
  else if (cleanQuery.includes('sub') || cleanQuery.includes('bell')) codes = PACKS.subscribe;
  else { codes = [...PACKS.trending, ...PACKS.love, ...PACKS.like, ...PACKS.subscribe]; }
  const notoBase = getMatchingAnimated3DEmojis(cleanQuery);
  const twemojiItems: GiphyMediaItem[] = codes.map((code, idx) => {
    const url = `https://jsdelivr.net{code}.svg`;
    return { id: `tw_${cleanQuery}_${page}_${idx}_${code}`, title: `Sticker ${idx + 1}`, previewUrl: url, url, width: 120, height: 120, isSticker: true };
  });
  const combined = [...notoBase, ...twemojiItems];
  const pageSize = Math.max(105, limit);
  const offset = (page - 1) * pageSize;
  const paged = Array.from({ length: pageSize }, (_, i) => {
    const item = combined[(offset + i) % combined.length];
    return { ...item, id: `${item.id}_p${page}_${i}` };
  });
  return { items: paged, nextPos: String(page + 1), hasMore: page < 10, offlineFallback: false };
}
    };
  }
}

export interface InitialMediaInput {
  uri?: string;
  src?: string;
  type?: 'photo' | 'video';
  title?: string;
  duration?: number;
}

export function buildInitialClips(
  initialMedia?: string | InitialMediaInput | InitialMediaInput[] | null
): MediaClip[] {
  if (!initialMedia) return INITIAL_CLIPS;
  const list = Array.isArray(initialMedia) ? initialMedia : [initialMedia];
  const normalized: MediaClip[] = [];
  list.forEach((item, idx) => {
    if (!item) return;
    const rawUri = typeof item === 'string' ? item : item.uri || item.src;
    if (!rawUri) return;
    const inferredVideo =
      typeof item !== 'string' && item.type
        ? item.type === 'video'
        : /\.(mp4|mov|webm|m4v)(\?|$)/i.test(rawUri);
    const dur =
      typeof item !== 'string' && typeof item.duration === 'number' && item.duration > 0
        ? Math.max(0.5, Number(item.duration.toFixed(1)))
        : inferredVideo
        ? 6.0
        : 5.0;
    normalized.push({
      id: `clip-${Date.now()}-${idx}`,
      type: inferredVideo ? 'video' : 'photo',
      title:
        (typeof item !== 'string' && item.title) ||
        (inferredVideo ? `Video ${idx + 1}` : `Photo ${idx + 1}`),
      src: rawUri,
      duration: dur,
      trimStart: 0,
      trimEnd: dur,
      maxDuration: inferredVideo ? dur : Math.max(dur, 600.0),
      volume: 1.0,
      muted: false,
      rotation: 0,
      flipH: false,
      flipV: false,
      crop: { ...DEFAULT_CROP },
    });
  });
  return normalized.length > 0 ? normalized : INITIAL_CLIPS;
}

export function syncEditorStateLayers(state: EditorState): EditorState {
  const clipSpanFallback = Math.max(
    1,
    Number(
      (state.clips || [])
        .reduce((sum, c) => sum + Math.max(0.5, (c.trimEnd ?? 5) - (c.trimStart ?? 0)), 0)
        .toFixed(1)
    )
  );
  const pips = Array.isArray(state.pips)
    ? state.pips
    : state.pip
    ? [state.pip]
    : [];
  const audioSegments = Array.isArray(state.audioSegments)
    ? state.audioSegments
    : state.audioTrack
    ? [
        {
          id: state.audioTrack.id || 'music_init_1',
          track: state.audioTrack,
          startTime: state.audioTrimStart ?? 0,
          endTime: state.audioTrimEnd ?? Math.max(clipSpanFallback, state.audioTrack.duration || clipSpanFallback),
          sourceStart: 0,
          zIndex: 1,
        },
      ]
    : [];

  const effectSegments = Array.isArray(state.effectSegments) ? state.effectSegments : [];
  const frameSegments = Array.isArray(state.frameSegments) ? state.frameSegments : [];
  const blurSegments = Array.isArray(state.blurSegments) ? state.blurSegments : [];

  const layers: UnifiedTimelineLayer[] = [
    ...audioSegments.map((s, idx) => ({
      id: s.id,
      type: 'music' as const,
      startTime: s.startTime ?? 0,
      endTime: s.endTime ?? Math.max(clipSpanFallback, s.track?.duration || clipSpanFallback),
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: s.zIndex ?? idx + 1,
      sourceStart: s.sourceStart ?? 0,
    })),
    ...state.texts.map((t, idx) => ({
      id: t.id,
      type: 'text' as const,
      startTime: t.startTime ?? 0,
      endTime: t.endTime ?? clipSpanFallback,
      x: t.x ?? 0,
      y: t.y ?? 0,
      scale: t.scale ?? 1,
      rotation: t.rotation ?? 0,
      zIndex: t.zIndex ?? 10 + idx,
    })),
    ...state.stickers.map((s, idx) => ({
      id: s.id,
      type: 'sticker' as const,
      startTime: s.startTime ?? 0,
      endTime: s.endTime ?? clipSpanFallback,
      x: s.x ?? 0,
      y: s.y ?? 0,
      scale: s.scale ?? 1,
      rotation: s.rotation ?? 0,
      zIndex: s.zIndex ?? 20 + idx,
    })),
    ...pips.map((p, idx) => ({
      id: p.id,
      type: 'pip' as const,
      startTime: p.startTime ?? 0,
      endTime: p.endTime ?? clipSpanFallback,
      x: p.x ?? 0,
      y: p.y ?? 0,
      scale: p.scale ?? 1,
      rotation: p.rotation ?? 0,
      zIndex: p.zIndex ?? 30 + idx,
    })),
    ...effectSegments.map((ef, idx) => ({
      id: ef.id,
      type: 'effect' as const,
      startTime: ef.startTime ?? 0,
      endTime: ef.endTime ?? Math.min(clipSpanFallback, (ef.startTime ?? 0) + 2.0),
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: ef.zIndex ?? 40 + idx,
    })),
    ...frameSegments.map((fr, idx) => ({
      id: fr.id,
      type: 'frame' as const,
      startTime: fr.startTime ?? 0,
      endTime: fr.endTime ?? clipSpanFallback,
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      zIndex: fr.zIndex ?? 50 + idx,
    })),
    ...blurSegments.map((bl, idx) => ({
      id: bl.id,
      type: 'blur' as const,
      startTime: bl.startTime ?? 0,
      endTime: bl.endTime ?? clipSpanFallback,
      x: bl.x ?? 0,
      y: bl.y ?? 0,
      scale: bl.scale ?? 1,
      rotation: bl.rotation ?? 0,
      zIndex: bl.zIndex ?? 60 + idx,
    })),
  ];

  return {
    ...state,
    pips,
    pip: pips[0] || null,
    audioSegments,
    audioTrack: audioSegments[0]?.track || null,
    audioTrimStart: audioSegments[0]?.startTime ?? 0,
    audioTrimEnd: audioSegments[0]?.endTime ?? 0,
    effectSegments,
    frameSegments,
    blurSegments,
    layers,
  };
}

export function createInitialEditorState(
  initialMedia?: string | InitialMediaInput | InitialMediaInput[] | null
): EditorState {
  const clips = buildInitialClips(initialMedia);
  const totalDur = Math.max(
    1,
    Number(clips.reduce((sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart), 0).toFixed(1))
  );
  return syncEditorStateLayers({
    clips,
    aspectId: '9:16',
    canvasBg: '#09090B',
    canvasGradient: null,
    canvasBlur: false,
    filterId: 'original',
    brightness: 0,
    contrast: 0,
    effectId: 'none',
    effectSegments: [],
    frameSegments: [],
    blurSegments: [],
    transitionId: 'dissolve',
    animationCategory: 'in',
    animationId: 'none',
    animationDuration: 0.8,
    stickers: [],
    texts: [],
    pip: null,
    pips: [],
    audioTrack: BUILTIN_TRACKS[0],
    audioSegments: [
      {
        id: 'music_init_1',
        track: BUILTIN_TRACKS[0],
        startTime: 0,
        endTime: totalDur,
        sourceStart: 0,
        zIndex: 1,
      },
    ],
    audioTrimStart: 0,
    audioTrimEnd: totalDur,
    originalVolume: 1.0,
    originalMuted: false,
    musicVolume: 0.85,
    recentColors: ['#FF3B5C', '#FBBF24', '#2DD4BF', '#60A5FA', '#A855F7', '#F97316'],
  });
}



