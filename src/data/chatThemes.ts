import {
  ChatRoomThemeConfig,
  ChatThemePresetId,
  RecycleBinMessageItem,
} from '../types';
import { saveAppStateToIndexedDB } from '../utils/mediaPersistence';

// === START: CHAT ===
export interface ChatThemePreset {
  id: Exclude<ChatThemePresetId, 'custom_photo'>;
  nameEn: string;
  nameHi: string;
  swatchGradient: string;
  wallpaperLight: string;
  wallpaperDark: string;
  sentBubbleBg: string;
  accentColor: string;
  isDarkSurface?: boolean;
}

export const CHAT_THEME_PRESETS: ChatThemePreset[] = [
  {
    id: 'default',
    nameEn: 'Default',
    nameHi: 'डिफ़ॉल्ट',
    swatchGradient: 'linear-gradient(135deg, #1877F2 0%, #60A5FA 100%)',
    wallpaperLight: '',
    wallpaperDark: '',
    sentBubbleBg: '#1877F2',
    accentColor: '#1877F2',
  },
  {
    id: 'classic_blue',
    nameEn: 'Classic Blue',
    nameHi: 'क्लासिक ब्लू',
    swatchGradient: 'linear-gradient(135deg, #1D4ED8 0%, #38BDF8 100%)',
    wallpaperLight:
      'radial-gradient(circle at 18% 18%, rgba(56, 189, 248, 0.24), transparent 52%), radial-gradient(circle at 86% 82%, rgba(37, 99, 235, 0.18), transparent 54%), linear-gradient(160deg, #EFF6FF 0%, #E0F2FE 50%, #F0F9FF 100%)',
    wallpaperDark:
      'radial-gradient(circle at 18% 18%, rgba(56, 189, 248, 0.16), transparent 52%), radial-gradient(circle at 86% 82%, rgba(37, 99, 235, 0.2), transparent 54%), linear-gradient(160deg, #091326 0%, #0B1933 55%, #071122 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #1D4ED8 0%, #0284C7 100%)',
    accentColor: '#2563EB',
  },
  {
    id: 'royal_purple',
    nameEn: 'Royal Purple',
    nameHi: 'रॉयल पर्पल',
    swatchGradient: 'linear-gradient(135deg, #6D28D9 0%, #A855F7 100%)',
    wallpaperLight:
      'radial-gradient(circle at 82% 16%, rgba(168, 85, 247, 0.22), transparent 50%), radial-gradient(circle at 16% 84%, rgba(99, 102, 241, 0.18), transparent 52%), linear-gradient(160deg, #F5F3FF 0%, #FAF5FF 50%, #EEF2FF 100%)',
    wallpaperDark:
      'radial-gradient(circle at 82% 16%, rgba(168, 85, 247, 0.2), transparent 50%), radial-gradient(circle at 16% 84%, rgba(99, 102, 241, 0.18), transparent 52%), linear-gradient(160deg, #140B24 0%, #1C1033 55%, #0E091A 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #6D28D9 0%, #9333EA 100%)',
    accentColor: '#7C3AED',
  },
  {
    id: 'emerald_mint',
    nameEn: 'Emerald Mint',
    nameHi: 'एमराल्ड मिंट',
    swatchGradient: 'linear-gradient(135deg, #059669 0%, #34D399 100%)',
    wallpaperLight:
      'radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.2), transparent 50%), radial-gradient(circle at 82% 80%, rgba(20, 184, 166, 0.18), transparent 54%), linear-gradient(160deg, #ECFDF5 0%, #F0FDF4 50%, #CCFBF1 100%)',
    wallpaperDark:
      'radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.18), transparent 50%), radial-gradient(circle at 82% 80%, rgba(20, 184, 166, 0.16), transparent 54%), linear-gradient(160deg, #061A14 0%, #09241B 55%, #04130E 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)',
    accentColor: '#059669',
  },
  {
    id: 'sunset_coral',
    nameEn: 'Sunset Coral',
    nameHi: 'सनसेट कोरल',
    swatchGradient: 'linear-gradient(135deg, #E11D48 0%, #FB923C 100%)',
    wallpaperLight:
      'radial-gradient(circle at 80% 18%, rgba(251, 146, 60, 0.25), transparent 52%), radial-gradient(circle at 18% 82%, rgba(244, 63, 94, 0.18), transparent 52%), linear-gradient(160deg, #FFF1F2 0%, #FFF7ED 55%, #FFEDD5 100%)',
    wallpaperDark:
      'radial-gradient(circle at 80% 18%, rgba(251, 146, 60, 0.18), transparent 52%), radial-gradient(circle at 18% 82%, rgba(244, 63, 94, 0.18), transparent 52%), linear-gradient(160deg, #210B14 0%, #261215 55%, #160A0E 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #E11D48 0%, #F97316 100%)',
    accentColor: '#E11D48',
  },
  {
    id: 'midnight_dark',
    nameEn: 'Midnight Dark',
    nameHi: 'मिडनाइट डार्क',
    swatchGradient: 'linear-gradient(135deg, #0F172A 0%, #312E81 100%)',
    wallpaperLight:
      'radial-gradient(circle at 22% 16%, rgba(56, 189, 248, 0.16), transparent 44%), radial-gradient(circle at 78% 76%, rgba(99, 102, 241, 0.2), transparent 48%), linear-gradient(165deg, #090D18 0%, #111827 52%, #0B1120 100%)',
    wallpaperDark:
      'radial-gradient(circle at 22% 16%, rgba(56, 189, 248, 0.16), transparent 44%), radial-gradient(circle at 78% 76%, rgba(99, 102, 241, 0.2), transparent 48%), linear-gradient(165deg, #060912 0%, #0F172A 52%, #080C17 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
    accentColor: '#3B82F6',
    isDarkSurface: true,
  },
  {
    id: 'rose_gold',
    nameEn: 'Rose Gold',
    nameHi: 'रोज़ गोल्ड',
    swatchGradient: 'linear-gradient(135deg, #DB2777 0%, #F59E0B 100%)',
    wallpaperLight:
      'radial-gradient(circle at 22% 24%, rgba(244, 114, 182, 0.22), transparent 52%), radial-gradient(circle at 82% 78%, rgba(251, 191, 36, 0.18), transparent 52%), linear-gradient(160deg, #FDF2F8 0%, #FFF1F2 55%, #FEF3C7 100%)',
    wallpaperDark:
      'radial-gradient(circle at 22% 24%, rgba(244, 114, 182, 0.18), transparent 52%), radial-gradient(circle at 82% 78%, rgba(251, 191, 36, 0.14), transparent 52%), linear-gradient(160deg, #220D1A 0%, #26121A 55%, #170B11 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #DB2777 0%, #EA580C 100%)',
    accentColor: '#DB2777',
  },
  {
    id: 'ocean_breeze',
    nameEn: 'Ocean Breeze',
    nameHi: 'ओशन ब्रीज़',
    swatchGradient: 'linear-gradient(135deg, #0284C7 0%, #06B6D4 100%)',
    wallpaperLight:
      'radial-gradient(circle at 75% 20%, rgba(6, 182, 212, 0.24), transparent 50%), radial-gradient(circle at 18% 76%, rgba(14, 165, 233, 0.2), transparent 52%), linear-gradient(160deg, #ECFEFF 0%, #E0F2FE 55%, #F0FDFA 100%)',
    wallpaperDark:
      'radial-gradient(circle at 75% 20%, rgba(6, 182, 212, 0.18), transparent 50%), radial-gradient(circle at 18% 76%, rgba(14, 165, 233, 0.16), transparent 52%), linear-gradient(160deg, #061A24 0%, #0A2230 55%, #05131B 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #0284C7 0%, #0891B2 100%)',
    accentColor: '#0284C7',
  },
  {
    id: 'festive_saffron',
    nameEn: 'Festive Saffron',
    nameHi: 'केसरिया उत्सव',
    swatchGradient: 'linear-gradient(135deg, #EA580C 0%, #FACC15 100%)',
    wallpaperLight:
      'radial-gradient(circle at 18% 18%, rgba(255, 153, 51, 0.26), transparent 52%), radial-gradient(circle at 82% 84%, rgba(234, 179, 8, 0.2), transparent 52%), linear-gradient(160deg, #FFF7ED 0%, #FEFCE8 55%, #FFEDD5 100%)',
    wallpaperDark:
      'radial-gradient(circle at 18% 18%, rgba(255, 153, 51, 0.18), transparent 52%), radial-gradient(circle at 82% 84%, rgba(234, 179, 8, 0.14), transparent 52%), linear-gradient(160deg, #211206 0%, #261608 55%, #160D04 100%)',
    sentBubbleBg: 'linear-gradient(135deg, #EA580C 0%, #D97706 100%)',
    accentColor: '#EA580C',
  },
];

export function getChatThemePreset(id?: ChatThemePresetId): ChatThemePreset {
  if (!id || id === 'custom_photo') return CHAT_THEME_PRESETS[0];
  return CHAT_THEME_PRESETS.find((preset) => preset.id === id) ?? CHAT_THEME_PRESETS[0];
}

export const CHAT_THEMES_STORAGE_KEY = 'social_india_per_chat_themes_v1';
export const CHAT_RECYCLE_BIN_STORAGE_KEY = 'social_india_chat_recycle_bin_v1';

export function loadStoredChatThemes(): Record<string, ChatRoomThemeConfig> {
  try {
    const raw = localStorage.getItem(CHAT_THEMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, ChatRoomThemeConfig>;
    }
    return {};
  } catch {
    return {};
  }
}

export function saveStoredChatThemes(themes: Record<string, ChatRoomThemeConfig>): void {
  try {
    localStorage.setItem(CHAT_THEMES_STORAGE_KEY, JSON.stringify(themes));
  } catch {
    // Ignore storage quota errors cleanly
  }
  void saveAppStateToIndexedDB(CHAT_THEMES_STORAGE_KEY, themes);
}

export function loadStoredChatRecycleBin(): RecycleBinMessageItem[] {
  try {
    const raw = localStorage.getItem(CHAT_RECYCLE_BIN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecycleBinMessageItem[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredChatRecycleBin(items: RecycleBinMessageItem[]): void {
  try {
    localStorage.setItem(CHAT_RECYCLE_BIN_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
  void saveAppStateToIndexedDB(CHAT_RECYCLE_BIN_STORAGE_KEY, items);
}
// === END: CHAT ===
