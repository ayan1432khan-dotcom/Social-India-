import {
  NotificationEventCategory,
  NotificationPreferences,
  ToneId,
} from '../types';

export interface TonePreset {
  id: ToneId;
  nameEn: string;
  nameHi: string;
  descEn: string;
  descHi: string;
}

export const TONE_LIBRARY: TonePreset[] = [
  {
    id: 'soft_pop',
    nameEn: 'Soft Pop',
    nameHi: 'सॉफ्ट पॉप',
    descEn: 'Warm, gentle rounded pop',
    descHi: 'मधुर और कोमल पॉप ध्वनि',
  },
  {
    id: 'crystal_drop',
    nameEn: 'Crystal Drop',
    nameHi: 'क्रिस्टल ड्रॉप',
    descEn: 'Bright crystalline chime',
    descHi: 'साफ़ क्रिस्टल जैसी घंटी',
  },
  {
    id: 'water_bubble',
    nameEn: 'Water Bubble',
    nameHi: 'वॉटर बबल',
    descEn: 'Smooth liquid droplet',
    descHi: 'पानी की बूंद जैसी मधुर ध्वनि',
  },
  {
    id: 'classic_bell',
    nameEn: 'Classic Bell',
    nameHi: 'क्लासिक बेल',
    descEn: 'Harmonic dual-tone bell',
    descHi: 'पारंपरिक मधुर बेल टोन',
  },
  {
    id: 'digital_tap',
    nameEn: 'Digital Tap',
    nameHi: 'डिजिटल टैप',
    descEn: 'Crisp modern tactile tap',
    descHi: 'आधुनिक हल्का डिजिटल टैप',
  },
  {
    id: 'namaste_chime',
    nameEn: 'Namaste Chime',
    nameHi: 'नमस्ते चाइम',
    descEn: 'Serene harmonic fifth chord',
    descHi: 'शांत और आध्यात्मिक सुर-चाइम',
  },
  {
    id: 'subtle_click',
    nameEn: 'Subtle Click',
    nameHi: 'सटल क्लिक',
    descEn: 'Ultra-light minimal tick',
    descHi: 'बेहद हल्की सूक्ष्म क्लिक',
  },
  {
    id: 'none',
    nameEn: 'None (Silent)',
    nameHi: 'कोई नहीं (मौन)',
    descEn: 'No sound',
    descHi: 'ध्वनि बंद रखें',
  },
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  mode: 'tone_and_vibrate',
  notificationTone: 'namaste_chime',
  screenPressEnabled: true,
  screenPressTone: 'soft_pop',
  volume: 80,
  customCategories: {
    messages: true,
    likes: true,
    comments: true,
    friendRequests: true,
    silentMute: false,
  },
};

export function getTonePreset(id: ToneId): TonePreset {
  return TONE_LIBRARY.find((t) => t.id === id) ?? TONE_LIBRARY[0];
}

let sharedAudioContext: AudioContext | null = null;
let sharedMasterGain: GainNode | null = null;
let isAudioUnlocked = false;
let currentVolumeRatio = DEFAULT_NOTIFICATION_PREFS.volume / 100;

function clampVolumeRatio(volumePercent: number): number {
  if (!Number.isFinite(volumePercent)) return 0.8;
  return Math.max(0, Math.min(1, volumePercent / 100));
}

function getOrCreateAudioGraph(): { ctx: AudioContext; masterGain: GainNode } | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new Ctx();
    sharedMasterGain = sharedAudioContext.createGain();
    sharedMasterGain.gain.setValueAtTime(currentVolumeRatio, sharedAudioContext.currentTime);
    sharedMasterGain.connect(sharedAudioContext.destination);
  } else if (!sharedMasterGain) {
    sharedMasterGain = sharedAudioContext.createGain();
    sharedMasterGain.gain.setValueAtTime(currentVolumeRatio, sharedAudioContext.currentTime);
    sharedMasterGain.connect(sharedAudioContext.destination);
  }

  return { ctx: sharedAudioContext, masterGain: sharedMasterGain };
}

/**
 * Unlocks the single shared AudioContext on the very first user pointerdown gesture
 * so Web Audio works reliably across iOS Safari & Android Chrome.
 */
export function unlockAudioContext(): void {
  const graph = getOrCreateAudioGraph();
  if (!graph) return;
  const { ctx } = graph;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  if (!isAudioUnlocked) {
    isAudioUnlocked = true;
    try {
      const silentBuffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = silentBuffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore silent prime errors
    }
  }
}

export function setMasterVolume(volumePercent: number): void {
  currentVolumeRatio = clampVolumeRatio(volumePercent);
  if (sharedAudioContext && sharedMasterGain) {
    try {
      sharedMasterGain.gain.setValueAtTime(
        currentVolumeRatio,
        sharedAudioContext.currentTime
      );
    } catch {
      // Ignore gain update errors
    }
  }
}

export function playTone(
  toneId: ToneId,
  intensity: 'press' | 'notification' = 'notification',
  volumeOverridePercent?: number
): void {
  if (toneId === 'none') return;
  const effectiveRatio =
    volumeOverridePercent !== undefined
      ? clampVolumeRatio(volumeOverridePercent)
      : currentVolumeRatio;
  if (effectiveRatio <= 0.001) return;

  const graph = getOrCreateAudioGraph();
  if (!graph) return;
  const { ctx, masterGain } = graph;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  try {
    masterGain.gain.setValueAtTime(effectiveRatio, ctx.currentTime);
  } catch {
    // Ignore gain set errors
  }

  const now = ctx.currentTime;
  const baseVol = intensity === 'press' ? 0.24 : 0.36;

  const playOsc = (
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    gainPeak: number,
    delaySec = 0
  ) => {
    const startAt = now + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startAt);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startAt + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(gainPeak, startAt + Math.min(0.014, durationSec * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.025);
  };

  switch (toneId) {
    case 'soft_pop': {
      playOsc('sine', 340, 620, 0.06, baseVol * 0.85, 0);
      playOsc('sine', 620, 440, 0.05, baseVol * 0.45, 0.035);
      break;
    }
    case 'crystal_drop': {
      playOsc('sine', 1175, 1760, 0.12, baseVol * 0.75, 0);
      playOsc('triangle', 2350, 1760, 0.18, baseVol * 0.25, 0.03);
      break;
    }
    case 'water_bubble': {
      playOsc('sine', 420, 960, 0.11, baseVol * 0.85, 0);
      playOsc('sine', 760, 1180, 0.08, baseVol * 0.35, 0.055);
      break;
    }
    case 'classic_bell': {
      playOsc('sine', 880, 880, 0.32, baseVol * 0.75, 0);
      playOsc('sine', 1320, 1318, 0.26, baseVol * 0.38, 0.01);
      break;
    }
    case 'digital_tap': {
      playOsc('triangle', 820, 480, 0.045, baseVol * 0.7, 0);
      break;
    }
    case 'namaste_chime': {
      playOsc('sine', 528, 528, 0.38, baseVol * 0.6, 0);
      playOsc('sine', 792, 792, 0.34, baseVol * 0.45, 0.05);
      playOsc('sine', 1056, 1056, 0.36, baseVol * 0.32, 0.1);
      break;
    }
    case 'subtle_click': {
      playOsc('sine', 1150, 420, 0.028, baseVol * 0.55, 0);
      break;
    }
  }
}

export function playVolumeSampleBeep(volumePercent: number): void {
  setMasterVolume(volumePercent);
  if (volumePercent <= 0) return;
  playTone('soft_pop', 'notification', volumePercent);
}

export function triggerVibration(pattern: number | number[] = [200, 100, 200]): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  try {
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

export function triggerNotificationFeedback(
  prefs: NotificationPreferences,
  category: NotificationEventCategory = 'general',
  masterEnabled = true
): void {
  if (!masterEnabled) return;
  setMasterVolume(prefs.volume);

  if (prefs.mode === 'only_tone') {
    playTone(prefs.notificationTone, 'notification', prefs.volume);
    return;
  }

  if (prefs.mode === 'only_vibrate') {
    triggerVibration([200, 100, 200]);
    return;
  }

  if (prefs.mode === 'tone_and_vibrate') {
    playTone(prefs.notificationTone, 'notification', prefs.volume);
    triggerVibration([200, 100, 200]);
    return;
  }

  // Manual / Custom mode
  if (prefs.customCategories.silentMute) {
    return;
  }

  const categoryAllowed =
    category === 'messages'
      ? prefs.customCategories.messages
      : category === 'likes'
      ? prefs.customCategories.likes
      : category === 'comments'
      ? prefs.customCategories.comments
      : category === 'friendRequests'
      ? prefs.customCategories.friendRequests
      : prefs.customCategories.messages ||
        prefs.customCategories.likes ||
        prefs.customCategories.comments ||
        prefs.customCategories.friendRequests;

  if (!categoryAllowed) return;

  playTone(prefs.notificationTone, 'notification', prefs.volume);
  triggerVibration([200, 100, 200]);
}
