import { ThemeColorId } from '../types';

export interface ThemeColorPreset {
  id: ThemeColorId;
  nameEn: string;
  nameHi: string;
  hex: string;
  navTop: string;
  navUpper: string;
  navBase: string;
  navDark: string;
  btnTop: string;
  btnMid: string;
  btnBottom: string;
  btnBorder: string;
  btnBorderHover: string;
  glowStrong: string;
  glowSoft: string;
  glowBtn: string;
  glowBtnInner: string;
  glowBtnHover: string;
  accentLight: string;
  accentDark: string;
  softBgLight: string;
  softBgDark: string;
  borderSoft: string;
}

export const THEME_COLOR_STORAGE_KEY = 'msa_theme_color';

export const THEME_COLORS: ThemeColorPreset[] = [
  {
    id: 'royal_blue',
    nameEn: 'Royal India Blue',
    nameHi: 'रॉयल इंडिया ब्लू',
    hex: '#2563eb',
    navTop: '#93c5fd',
    navUpper: '#3b82f6',
    navBase: '#2563eb',
    navDark: '#1d4ed8',
    btnTop: '#3b82f6',
    btnMid: '#1d4ed8',
    btnBottom: '#1e40af',
    btnBorder: 'rgba(191, 219, 254, 0.72)',
    btnBorderHover: 'rgba(219, 234, 254, 0.92)',
    glowStrong: '#2563eb',
    glowSoft: 'rgba(37, 99, 235, 0.85)',
    glowBtn: 'rgba(37, 99, 235, 0.65)',
    glowBtnInner: 'rgba(59, 130, 246, 0.8)',
    glowBtnHover: 'rgba(59, 130, 246, 0.95)',
    accentLight: '#1877F2',
    accentDark: '#60A5FA',
    softBgLight: 'rgba(37, 99, 235, 0.1)',
    softBgDark: 'rgba(59, 130, 246, 0.2)',
    borderSoft: 'rgba(37, 99, 235, 0.28)',
  },
  {
    id: 'saffron',
    nameEn: 'Saffron Glow',
    nameHi: 'केसरिया चमक',
    hex: '#f97316',
    navTop: '#fdba74',
    navUpper: '#fb923c',
    navBase: '#f97316',
    navDark: '#ea580c',
    btnTop: '#fb923c',
    btnMid: '#ea580c',
    btnBottom: '#c2410c',
    btnBorder: 'rgba(254, 215, 170, 0.78)',
    btnBorderHover: 'rgba(255, 237, 213, 0.95)',
    glowStrong: '#f97316',
    glowSoft: 'rgba(249, 115, 22, 0.85)',
    glowBtn: 'rgba(234, 88, 12, 0.65)',
    glowBtnInner: 'rgba(251, 146, 60, 0.8)',
    glowBtnHover: 'rgba(251, 146, 60, 0.95)',
    accentLight: '#ea580c',
    accentDark: '#fb923c',
    softBgLight: 'rgba(249, 115, 22, 0.1)',
    softBgDark: 'rgba(251, 146, 60, 0.2)',
    borderSoft: 'rgba(249, 115, 22, 0.3)',
  },
  {
    id: 'emerald',
    nameEn: 'Emerald Green',
    nameHi: 'पन्ना हरा',
    hex: '#10b981',
    navTop: '#6ee7b7',
    navUpper: '#34d399',
    navBase: '#10b981',
    navDark: '#059669',
    btnTop: '#34d399',
    btnMid: '#059669',
    btnBottom: '#047857',
    btnBorder: 'rgba(167, 243, 208, 0.78)',
    btnBorderHover: 'rgba(209, 250, 229, 0.95)',
    glowStrong: '#10b981',
    glowSoft: 'rgba(16, 185, 129, 0.85)',
    glowBtn: 'rgba(5, 150, 105, 0.65)',
    glowBtnInner: 'rgba(52, 211, 153, 0.8)',
    glowBtnHover: 'rgba(52, 211, 153, 0.95)',
    accentLight: '#059669',
    accentDark: '#34d399',
    softBgLight: 'rgba(16, 185, 129, 0.1)',
    softBgDark: 'rgba(52, 211, 153, 0.2)',
    borderSoft: 'rgba(16, 185, 129, 0.3)',
  },
  {
    id: 'crimson',
    nameEn: 'Crimson Rose',
    nameHi: 'क्रिमसन रोज़',
    hex: '#e11d48',
    navTop: '#fda4af',
    navUpper: '#fb7185',
    navBase: '#e11d48',
    navDark: '#be123c',
    btnTop: '#fb7185',
    btnMid: '#e11d48',
    btnBottom: '#9f1239',
    btnBorder: 'rgba(254, 205, 211, 0.78)',
    btnBorderHover: 'rgba(255, 228, 230, 0.95)',
    glowStrong: '#e11d48',
    glowSoft: 'rgba(225, 29, 72, 0.85)',
    glowBtn: 'rgba(225, 29, 72, 0.62)',
    glowBtnInner: 'rgba(251, 113, 133, 0.8)',
    glowBtnHover: 'rgba(251, 113, 133, 0.95)',
    accentLight: '#e11d48',
    accentDark: '#fb7185',
    softBgLight: 'rgba(225, 29, 72, 0.1)',
    softBgDark: 'rgba(251, 113, 133, 0.2)',
    borderSoft: 'rgba(225, 29, 72, 0.3)',
  },
  {
    id: 'royal_purple',
    nameEn: 'Royal Purple',
    nameHi: 'रॉयल बैंगनी',
    hex: '#7c3aed',
    navTop: '#c4b5fd',
    navUpper: '#a78bfa',
    navBase: '#7c3aed',
    navDark: '#6d28d9',
    btnTop: '#a78bfa',
    btnMid: '#7c3aed',
    btnBottom: '#5b21b6',
    btnBorder: 'rgba(221, 214, 254, 0.78)',
    btnBorderHover: 'rgba(237, 233, 254, 0.95)',
    glowStrong: '#7c3aed',
    glowSoft: 'rgba(124, 58, 237, 0.85)',
    glowBtn: 'rgba(124, 58, 237, 0.65)',
    glowBtnInner: 'rgba(167, 139, 250, 0.8)',
    glowBtnHover: 'rgba(167, 139, 250, 0.95)',
    accentLight: '#7c3aed',
    accentDark: '#a78bfa',
    softBgLight: 'rgba(124, 58, 237, 0.1)',
    softBgDark: 'rgba(167, 139, 250, 0.2)',
    borderSoft: 'rgba(124, 58, 237, 0.3)',
  },
  {
    id: 'turquoise',
    nameEn: 'Turquoise Cyan',
    nameHi: 'फ़िरोज़ा सियान',
    hex: '#06b6d4',
    navTop: '#67e8f9',
    navUpper: '#22d3ee',
    navBase: '#06b6d4',
    navDark: '#0891b2',
    btnTop: '#22d3ee',
    btnMid: '#0891b2',
    btnBottom: '#0e7490',
    btnBorder: 'rgba(165, 243, 252, 0.78)',
    btnBorderHover: 'rgba(207, 250, 254, 0.95)',
    glowStrong: '#06b6d4',
    glowSoft: 'rgba(6, 182, 212, 0.85)',
    glowBtn: 'rgba(8, 145, 178, 0.65)',
    glowBtnInner: 'rgba(34, 211, 238, 0.8)',
    glowBtnHover: 'rgba(34, 211, 238, 0.95)',
    accentLight: '#0891b2',
    accentDark: '#22d3ee',
    softBgLight: 'rgba(6, 182, 212, 0.1)',
    softBgDark: 'rgba(34, 211, 238, 0.2)',
    borderSoft: 'rgba(6, 182, 212, 0.3)',
  },
  {
    id: 'golden',
    nameEn: 'Golden Amber',
    nameHi: 'सुनहरा अंबर',
    hex: '#f59e0b',
    navTop: '#fcd34d',
    navUpper: '#fbbf24',
    navBase: '#f59e0b',
    navDark: '#d97706',
    btnTop: '#fbbf24',
    btnMid: '#d97706',
    btnBottom: '#b45309',
    btnBorder: 'rgba(253, 230, 138, 0.82)',
    btnBorderHover: 'rgba(254, 243, 199, 0.95)',
    glowStrong: '#f59e0b',
    glowSoft: 'rgba(245, 158, 11, 0.85)',
    glowBtn: 'rgba(217, 119, 6, 0.62)',
    glowBtnInner: 'rgba(251, 191, 36, 0.8)',
    glowBtnHover: 'rgba(251, 191, 36, 0.95)',
    accentLight: '#d97706',
    accentDark: '#fbbf24',
    softBgLight: 'rgba(245, 158, 11, 0.11)',
    softBgDark: 'rgba(251, 191, 36, 0.2)',
    borderSoft: 'rgba(245, 158, 11, 0.32)',
  },
  {
    id: 'magenta',
    nameEn: 'Magenta Pink',
    nameHi: 'मैजेंटा गुलाबी',
    hex: '#db2777',
    navTop: '#f9a8d4',
    navUpper: '#f472b6',
    navBase: '#db2777',
    navDark: '#be185d',
    btnTop: '#f472b6',
    btnMid: '#db2777',
    btnBottom: '#9d174d',
    btnBorder: 'rgba(251, 207, 232, 0.78)',
    btnBorderHover: 'rgba(252, 231, 243, 0.95)',
    glowStrong: '#db2777',
    glowSoft: 'rgba(219, 39, 119, 0.85)',
    glowBtn: 'rgba(219, 39, 119, 0.62)',
    glowBtnInner: 'rgba(244, 114, 182, 0.8)',
    glowBtnHover: 'rgba(244, 114, 182, 0.95)',
    accentLight: '#db2777',
    accentDark: '#f472b6',
    softBgLight: 'rgba(219, 39, 119, 0.1)',
    softBgDark: 'rgba(244, 114, 182, 0.2)',
    borderSoft: 'rgba(219, 39, 119, 0.3)',
  },
  {
    id: 'indigo',
    nameEn: 'Indigo Night',
    nameHi: 'इंडिगो नाइट',
    hex: '#4f46e5',
    navTop: '#a5b4fc',
    navUpper: '#818cf8',
    navBase: '#4f46e5',
    navDark: '#4338ca',
    btnTop: '#818cf8',
    btnMid: '#4f46e5',
    btnBottom: '#3730a3',
    btnBorder: 'rgba(199, 210, 254, 0.78)',
    btnBorderHover: 'rgba(224, 231, 255, 0.95)',
    glowStrong: '#4f46e5',
    glowSoft: 'rgba(79, 70, 229, 0.85)',
    glowBtn: 'rgba(79, 70, 229, 0.65)',
    glowBtnInner: 'rgba(129, 140, 248, 0.8)',
    glowBtnHover: 'rgba(129, 140, 248, 0.95)',
    accentLight: '#4f46e5',
    accentDark: '#818cf8',
    softBgLight: 'rgba(79, 70, 229, 0.1)',
    softBgDark: 'rgba(129, 140, 248, 0.2)',
    borderSoft: 'rgba(79, 70, 229, 0.3)',
  },
  {
    id: 'teal',
    nameEn: 'Teal Ocean',
    nameHi: 'टील सागर',
    hex: '#0d9488',
    navTop: '#5eead4',
    navUpper: '#2dd4bf',
    navBase: '#0d9488',
    navDark: '#0f766e',
    btnTop: '#2dd4bf',
    btnMid: '#0d9488',
    btnBottom: '#115e59',
    btnBorder: 'rgba(153, 246, 228, 0.78)',
    btnBorderHover: 'rgba(204, 251, 241, 0.95)',
    glowStrong: '#0d9488',
    glowSoft: 'rgba(13, 148, 136, 0.85)',
    glowBtn: 'rgba(13, 148, 136, 0.62)',
    glowBtnInner: 'rgba(45, 212, 191, 0.8)',
    glowBtnHover: 'rgba(45, 212, 191, 0.95)',
    accentLight: '#0d9488',
    accentDark: '#2dd4bf',
    softBgLight: 'rgba(13, 148, 136, 0.1)',
    softBgDark: 'rgba(45, 212, 191, 0.2)',
    borderSoft: 'rgba(13, 148, 136, 0.3)',
  },
  {
    id: 'ruby',
    nameEn: 'Ruby Red',
    nameHi: 'रूबी लाल',
    hex: '#dc2626',
    navTop: '#fca5a5',
    navUpper: '#f87171',
    navBase: '#dc2626',
    navDark: '#b91c1c',
    btnTop: '#f87171',
    btnMid: '#dc2626',
    btnBottom: '#991b1b',
    btnBorder: 'rgba(254, 202, 202, 0.78)',
    btnBorderHover: 'rgba(254, 226, 226, 0.95)',
    glowStrong: '#dc2626',
    glowSoft: 'rgba(220, 38, 38, 0.85)',
    glowBtn: 'rgba(220, 38, 38, 0.62)',
    glowBtnInner: 'rgba(248, 113, 113, 0.8)',
    glowBtnHover: 'rgba(248, 113, 113, 0.95)',
    accentLight: '#dc2626',
    accentDark: '#f87171',
    softBgLight: 'rgba(220, 38, 38, 0.1)',
    softBgDark: 'rgba(248, 113, 113, 0.2)',
    borderSoft: 'rgba(220, 38, 38, 0.3)',
  },
  {
    id: 'slate',
    nameEn: 'Midnight Slate',
    nameHi: 'मिडनाइट स्लेट',
    hex: '#334155',
    navTop: '#cbd5e1',
    navUpper: '#64748b',
    navBase: '#334155',
    navDark: '#1e293b',
    btnTop: '#64748b',
    btnMid: '#334155',
    btnBottom: '#0f172a',
    btnBorder: 'rgba(203, 213, 225, 0.72)',
    btnBorderHover: 'rgba(226, 232, 240, 0.92)',
    glowStrong: '#475569',
    glowSoft: 'rgba(71, 85, 105, 0.85)',
    glowBtn: 'rgba(51, 65, 85, 0.65)',
    glowBtnInner: 'rgba(100, 116, 139, 0.8)',
    glowBtnHover: 'rgba(148, 163, 184, 0.9)',
    accentLight: '#334155',
    accentDark: '#cbd5e1',
    softBgLight: 'rgba(51, 65, 85, 0.1)',
    softBgDark: 'rgba(148, 163, 184, 0.2)',
    borderSoft: 'rgba(71, 85, 105, 0.32)',
  },
];

export function getThemeColorPreset(id: ThemeColorId): ThemeColorPreset {
  return THEME_COLORS.find((c) => c.id === id) ?? THEME_COLORS[0];
}

export function loadStoredThemeColor(): ThemeColorId {
  try {
    const raw = localStorage.getItem(THEME_COLOR_STORAGE_KEY);
    if (raw && THEME_COLORS.some((c) => c.id === raw)) {
      return raw as ThemeColorId;
    }
  } catch {
    // Ignore storage errors
  }
  return 'royal_blue';
}

export function saveStoredThemeColor(id: ThemeColorId): void {
  try {
    localStorage.setItem(THEME_COLOR_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors
  }
}

export function applyThemeColorVariables(id: ThemeColorId): void {
  if (typeof document === 'undefined') return;
  const preset = getThemeColorPreset(id);
  const root = document.documentElement.style;
  root.setProperty('--theme-base', preset.hex);
  root.setProperty('--theme-nav-top', preset.navTop);
  root.setProperty('--theme-nav-upper', preset.navUpper);
  root.setProperty('--theme-nav-base', preset.navBase);
  root.setProperty('--theme-nav-dark', preset.navDark);
  root.setProperty('--theme-btn-top', preset.btnTop);
  root.setProperty('--theme-btn-mid', preset.btnMid);
  root.setProperty('--theme-btn-bottom', preset.btnBottom);
  root.setProperty('--theme-btn-border', preset.btnBorder);
  root.setProperty('--theme-btn-border-hover', preset.btnBorderHover);
  root.setProperty('--theme-glow-strong', preset.glowStrong);
  root.setProperty('--theme-glow-soft', preset.glowSoft);
  root.setProperty('--theme-glow-btn', preset.glowBtn);
  root.setProperty('--theme-glow-btn-inner', preset.glowBtnInner);
  root.setProperty('--theme-glow-btn-hover', preset.glowBtnHover);
  root.setProperty('--theme-accent-light', preset.accentLight);
  root.setProperty('--theme-accent-dark', preset.accentDark);
  root.setProperty('--theme-soft-bg-light', preset.softBgLight);
  root.setProperty('--theme-soft-bg-dark', preset.softBgDark);
  root.setProperty('--theme-border-soft', preset.borderSoft);
}
