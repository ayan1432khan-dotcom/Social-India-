import { ChangeEvent, PointerEvent as ReactPointerEvent, useRef, useState } from 'react';
import {
  Disc3,
  Gauge,
  Music2,
  RotateCcw,
  Scissors,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TRENDING_MUSIC_TRACKS, VIDEO_SPEED_PRESETS } from './EditorData';

const generatedTrackUrlCache = new Map<string, string>();

function writeAsciiString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i += 1) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function encodeStereoWavBlob(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Blob {
  const numSamples = left.length;
  const buffer = new ArrayBuffer(44 + numSamples * 4);
  const view = new DataView(buffer);

  writeAsciiString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 4, true);
  writeAsciiString(view, 8, 'WAVE');
  writeAsciiString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 2, true); // stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true); // byte rate
  view.setUint16(32, 4, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAsciiString(view, 36, 'data');
  view.setUint32(40, numSamples * 4, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generates clean, seamless multi-bar musical background loops offline as stereo WAV Blob URLs
 * so Video/Reels/Story playback never fails due to external CDN CORS or offline restrictions.
 */
export function getMusicTrackAudioUrl(
  trackId: string | null | undefined,
  customUrl?: string | null
): string | null {
  if (!trackId) return null;
  if (trackId === 'custom') {
    return customUrl || null;
  }

  const cached = generatedTrackUrlCache.get(trackId);
  if (cached) return cached;
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return null;

  const sampleRate = 22050;
  let bpm = 96;
  let bars = 2;

  if (trackId === 'cinematic_beat') {
    bpm = 92;
    bars = 2;
  } else if (trackId === 'lofi_chill') {
    bpm = 78;
    bars = 2;
  } else if (trackId === 'desi_vibe') {
    bpm = 108;
    bars = 2;
  } else if (trackId === 'upbeat_pop') {
    bpm = 122;
    bars = 2;
  } else if (trackId === 'acoustic') {
    bpm = 96;
    bars = 2;
  } else {
    return null;
  }

  const beatSec = 60 / bpm;
  const totalBeats = bars * 4;
  const durationSec = beatSec * totalBeats;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const chordMap: Record<string, number[][]> = {
    cinematic_beat: [
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
      [48, 55, 60, 64], // C
      [43, 50, 55, 59], // G
    ],
    lofi_chill: [
      [50, 57, 60, 64], // Dm7
      [43, 50, 53, 59], // G7
      [48, 55, 59, 64], // Cmaj7
      [45, 52, 55, 60], // Am7
    ],
    desi_vibe: [
      [50, 57, 62, 66], // D major / Bhupali feel
      [45, 52, 57, 61], // A
      [47, 54, 59, 62], // Bm
      [43, 50, 55, 59], // G
    ],
    upbeat_pop: [
      [48, 55, 60, 64], // C
      [43, 50, 55, 59], // G
      [45, 52, 57, 60], // Am
      [41, 48, 53, 57], // F
    ],
    acoustic: [
      [43, 50, 55, 59], // G
      [48, 55, 60, 64], // C
      [45, 52, 57, 60], // Am
      [50, 57, 62, 66], // D
    ],
  };

  const chords = chordMap[trackId] ?? chordMap.upbeat_pop;

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    const beatPos = t / beatSec;
    const subBeat = beatPos % 1;
    const eighthBeat = (beatPos * 2) % 1;
    const chordIdx = Math.floor((beatPos / 2) % chords.length);
    const chord = chords[chordIdx];

    // Smooth bar boundary fade for seamless loop click-freedom
    const loopFade =
      Math.min(1, t / 0.025) * Math.min(1, Math.max(0, (durationSec - t) / 0.025));

    // Warm chord pad / pluck synthesis
    let padL = 0;
    let padR = 0;
    const chordLocalTime = (beatPos % 2) * beatSec;
    const padEnv =
      trackId === 'acoustic' || trackId === 'upbeat_pop'
        ? Math.exp(-chordLocalTime * 3.1) * Math.min(1, chordLocalTime / 0.012)
        : Math.sin((Math.PI * (beatPos % 2)) / 2) * 0.78 + 0.22;

    for (let c = 0; c < chord.length; c += 1) {
      const freq = midiToHz(chord[c]);
      const wave =
        Math.sin(2 * Math.PI * freq * t) +
        0.32 * Math.sin(4 * Math.PI * freq * t) +
        (trackId === 'cinematic_beat' ? 0.18 * Math.sin(Math.PI * freq * t) : 0);
      const pan = c % 2 === 0 ? 0.85 : 1.0;
      const panOther = c % 2 === 0 ? 1.0 : 0.85;
      padL += wave * padEnv * 0.085 * pan;
      padR += wave * padEnv * 0.085 * panOther;
    }

    // Bass groove
    const bassFreq = midiToHz(chord[0] - 12);
    const bassEnv =
      trackId === 'lofi_chill'
        ? Math.exp(-subBeat * 4.5)
        : Math.exp(-eighthBeat * 5.2);
    const bass =
      Math.sin(2 * Math.PI * bassFreq * t) * bassEnv * (trackId === 'cinematic_beat' ? 0.34 : 0.24);

    // Melodic top motif / arpeggio
    const stepIdx = Math.floor(beatPos * 2) % 4;
    const melodyMidi =
      trackId === 'desi_vibe'
        ? chord[stepIdx % chord.length] + 12
        : chord[(stepIdx + 1) % chord.length] + 12;
    const melFreq = midiToHz(melodyMidi);
    const melTime = eighthBeat * (beatSec / 2);
    const melEnv = Math.exp(-melTime * (trackId === 'acoustic' ? 7.5 : 5.5)) * Math.min(1, melTime / 0.01);
    const melody =
      (Math.sin(2 * Math.PI * melFreq * t) +
        0.24 * Math.sin(4 * Math.PI * melFreq * t)) *
      melEnv *
      (trackId === 'cinematic_beat' ? 0.11 : 0.18);

    // Kick drum pulse on beats 0, 2 (and all 4 for upbeat_pop / desi_vibe)
    const kickActive =
      trackId === 'upbeat_pop' || trackId === 'desi_vibe'
        ? subBeat < 0.28
        : Math.floor(beatPos) % 2 === 0 && subBeat < 0.32;
    let kick = 0;
    if (kickActive) {
      const kTime = subBeat * beatSec;
      const kFreq = 54 + 110 * Math.exp(-kTime * 34);
      kick = Math.sin(2 * Math.PI * kFreq * kTime) * Math.exp(-kTime * 16) * 0.32;
    }

    // Soft rhythmic tick / shaker on off-beats
    const hatTime = ((beatPos * 2 + 1) % 1) * (beatSec / 2);
    const hatEnv = Math.exp(-hatTime * 42);
    const pseudoNoise = Math.sin(i * 12.9898) * Math.cos(i * 78.233);
    const hat =
      trackId === 'cinematic_beat'
        ? 0
        : pseudoNoise * hatEnv * (trackId === 'lofi_chill' ? 0.045 : 0.07);

    // Gentle warm soft-clip limiting
    const rawL = (padL + bass + melody * 0.92 + kick + hat * 0.9) * loopFade;
    const rawR = (padR + bass + melody * 1.05 + kick + hat * 1.1) * loopFade;
    left[i] = Math.tanh(rawL * 1.15);
    right[i] = Math.tanh(rawR * 1.15);
  }

  const wavBlob = encodeStereoWavBlob(left, right, sampleRate);
  const url = URL.createObjectURL(wavBlob);
  generatedTrackUrlCache.set(trackId, url);
  return url;
}

export function formatTimeSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0.0s';
  if (sec < 60) {
    return `${sec.toFixed(1)}s`;
  }
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(1).padStart(4, '0');
  return `${mins}:${rem}`;
}

// ---------------------------------------------------------------------------
// 1. Video Trimmer & Cutter Timeline Scrubber
// ---------------------------------------------------------------------------
interface VideoTrimmerToolProps {
  duration: number;
  currentTime: number;
  trimStart: number;
  trimEnd: number;
  onChangeTrim: (nextStart: number, nextEnd: number, commitHistory?: boolean) => void;
  onSeek: (time: number) => void;
  onResetTrim: () => void;
}

const TIMELINE_BAR_HEIGHTS = [
  42, 68, 54, 88, 72, 46, 80, 94, 62, 50, 76, 86, 58, 40, 74, 92, 66, 52, 84, 70, 48, 82, 64, 44,
];

export function VideoTrimmerTool({
  duration,
  currentTime,
  trimStart,
  trimEnd,
  onChangeTrim,
  onSeek,
  onResetTrim,
}: VideoTrimmerToolProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragModeRef = useRef<'start' | 'end' | 'seek' | null>(null);
  const historySavedRef = useRef(false);

  const safeDuration = duration > 0 ? duration : Math.max(trimEnd, 10);
  const effectiveEnd = trimEnd > trimStart ? Math.min(trimEnd, safeDuration) : safeDuration;
  const effectiveStart = Math.max(0, Math.min(trimStart, effectiveEnd - 0.1));
  const minGap = Math.min(0.5, safeDuration * 0.15);

  const startPct = (effectiveStart / safeDuration) * 100;
  const endPct = (effectiveEnd / safeDuration) * 100;
  const clampedCur = Math.max(0, Math.min(safeDuration, currentTime));
  const playheadPct = (clampedCur / safeDuration) * 100;
  const clipDuration = Math.max(0, effectiveEnd - effectiveStart);

  const pointerToTime = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return ratio * safeDuration;
  };

  const applyTimeForDrag = (clientX: number, commit: boolean) => {
    const t = pointerToTime(clientX);
    const mode = dragModeRef.current;
    if (mode === 'start') {
      const nextStart = Math.max(0, Math.min(t, effectiveEnd - minGap));
      onChangeTrim(Number(nextStart.toFixed(2)), Number(effectiveEnd.toFixed(2)), commit);
      onSeek(nextStart);
    } else if (mode === 'end') {
      const nextEnd = Math.min(safeDuration, Math.max(t, effectiveStart + minGap));
      onChangeTrim(Number(effectiveStart.toFixed(2)), Number(nextEnd.toFixed(2)), commit);
      onSeek(Math.max(effectiveStart, nextEnd - 0.15));
    } else if (mode === 'seek') {
      const seekT = Math.max(effectiveStart, Math.min(effectiveEnd, t));
      onSeek(seekT);
    }
  };

  const handleTrackPointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    mode: 'start' | 'end' | 'seek'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    dragModeRef.current = mode;
    historySavedRef.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyTimeForDrag(e.clientX, mode !== 'seek');
    historySavedRef.current = true;
  };

  const handleTrackPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragModeRef.current) return;
    e.stopPropagation();
    applyTimeForDrag(e.clientX, false);
  };

  const handleTrackPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragModeRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    dragModeRef.current = null;
  };

  const isTrimmed = effectiveStart > 0.05 || effectiveEnd < safeDuration - 0.05;

  return (
    <div className="space-y-2.5">
      {/* Duration Readout & Quick Reset */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
        <div className="flex items-center gap-2 text-white/85">
          <Scissors className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>Start: {formatTimeSeconds(effectiveStart)}</span>
          <span className="text-white/35">•</span>
          <span className="text-blue-400">
            Clip: {formatTimeSeconds(clipDuration)}
          </span>
          <span className="text-white/35">•</span>
          <span>End: {formatTimeSeconds(effectiveEnd)}</span>
        </div>

        <button
          type="button"
          disabled={!isTrimmed}
          onClick={onResetTrim}
          className="min-h-[28px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Full Clip</span>
        </button>
      </div>

      {/* Interactive Timeline Scrubber with Start / End Handles */}
      <div className="px-3 py-1">
        <div
          ref={trackRef}
          onPointerDown={(e) => handleTrackPointerDown(e, 'seek')}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={handleTrackPointerUp}
          onPointerCancel={handleTrackPointerUp}
          role="group"
          aria-label="Video trim timeline"
          className="relative h-12 rounded-xl bg-zinc-900 border border-white/15 select-none touch-none cursor-pointer"
        >
          {/* Waveform / Filmstrip visual bars */}
          <div className="absolute inset-0 flex items-center justify-between px-2 pointer-events-none opacity-45">
            {TIMELINE_BAR_HEIGHTS.map((hPct, idx) => (
              <span
                key={idx}
                style={{ height: `${hPct * 0.55}%` }}
                className="w-1 rounded-full bg-white/60"
              />
            ))}
          </div>

          {/* Left dimmed trimmed-out area */}
          <div
            style={{ width: `${startPct}%` }}
            className="pointer-events-none absolute inset-y-0 left-0 rounded-l-xl bg-black/75"
          />

          {/* Right dimmed trimmed-out area */}
          <div
            style={{ width: `${Math.max(0, 100 - endPct)}%` }}
            className="pointer-events-none absolute inset-y-0 right-0 rounded-r-xl bg-black/75"
          />

          {/* Active selected highlight border */}
          <div
            style={{
              left: `${startPct}%`,
              width: `${Math.max(2, endPct - startPct)}%`,
            }}
            className="pointer-events-none absolute inset-y-0 border-y-[3px] border-blue-500 bg-blue-500/15"
          />

          {/* Playhead Needle */}
          <div
            style={{ left: `${playheadPct}%` }}
            className="pointer-events-none absolute -top-1 -bottom-1 w-[2.5px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)] z-10"
          />

          {/* Draggable START Handle */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Trim start handle"
            aria-valuemin={0}
            aria-valuemax={Number((effectiveEnd - minGap).toFixed(2))}
            aria-valuenow={Number(effectiveStart.toFixed(2))}
            onPointerDown={(e) => handleTrackPointerDown(e, 'start')}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
            style={{ left: `${startPct}%` }}
            className="absolute -top-1 -bottom-1 -translate-x-1/2 w-6 sm:w-5 rounded-lg bg-gradient-to-b from-blue-400 to-blue-700 border-2 border-white shadow-lg flex items-center justify-center cursor-ew-resize z-20 touch-none"
          >
            <span className="w-0.5 h-5 rounded-full bg-white" />
          </div>

          {/* Draggable END Handle */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Trim end handle"
            aria-valuemin={Number((effectiveStart + minGap).toFixed(2))}
            aria-valuemax={Number(safeDuration.toFixed(2))}
            aria-valuenow={Number(effectiveEnd.toFixed(2))}
            onPointerDown={(e) => handleTrackPointerDown(e, 'end')}
            onPointerMove={handleTrackPointerMove}
            onPointerUp={handleTrackPointerUp}
            onPointerCancel={handleTrackPointerUp}
            style={{ left: `${endPct}%` }}
            className="absolute -top-1 -bottom-1 -translate-x-1/2 w-6 sm:w-5 rounded-lg bg-gradient-to-b from-blue-400 to-blue-700 border-2 border-white shadow-lg flex items-center justify-center cursor-ew-resize z-20 touch-none"
          >
            <span className="w-0.5 h-5 rounded-full bg-white" />
          </div>
        </div>
      </div>

      {/* Fine nudge controls for precise mobile trimming */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-white/75">
        <div className="flex items-center gap-1">
          <span className="text-white/60 mr-1">In:</span>
          <button
            type="button"
            onClick={() => {
              const next = Math.max(0, Number((effectiveStart - 0.5).toFixed(2)));
              onChangeTrim(next, effectiveEnd, true);
              onSeek(next);
            }}
            className="min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            -0.5s
          </button>
          <button
            type="button"
            onClick={() => {
              const next = Math.min(effectiveEnd - minGap, Number((effectiveStart + 0.5).toFixed(2)));
              onChangeTrim(next, effectiveEnd, true);
              onSeek(next);
            }}
            className="min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            +0.5s
          </button>
        </div>

        <span className="hidden sm:inline text-white/55">
          Loops strictly inside trimmed range
        </span>

        <div className="flex items-center gap-1">
          <span className="text-white/60 mr-1">Out:</span>
          <button
            type="button"
            onClick={() => {
              const next = Math.max(effectiveStart + minGap, Number((effectiveEnd - 0.5).toFixed(2)));
              onChangeTrim(effectiveStart, next, true);
              onSeek(Math.max(effectiveStart, next - 0.25));
            }}
            className="min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            -0.5s
          </button>
          <button
            type="button"
            onClick={() => {
              const next = Math.min(safeDuration, Number((effectiveEnd + 0.5).toFixed(2)));
              onChangeTrim(effectiveStart, next, true);
              onSeek(Math.max(effectiveStart, next - 0.25));
            }}
            className="min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            +0.5s
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Playback Speed Selector (0.5x Slow-Mo, 1x Normal, 1.5x, 2x Fast)
// ---------------------------------------------------------------------------
interface VideoSpeedToolProps {
  playbackRate: number;
  clipDurationSec: number;
  onChangeRate: (rate: number) => void;
}

export function VideoSpeedTool({
  playbackRate,
  clipDurationSec,
  onChangeRate,
}: VideoSpeedToolProps) {
  const effectivePlayTime = clipDurationSec > 0 ? clipDurationSec / playbackRate : 0;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-bold text-white/90">
          <Gauge className="w-3.5 h-3.5 text-blue-400" />
          <span>Playback Speed</span>
        </span>
        {effectivePlayTime > 0 && (
          <span className="text-[11px] font-semibold text-white/70 tabular-nums">
            Duration at {playbackRate}x: {formatTimeSeconds(effectivePlayTime)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {VIDEO_SPEED_PRESETS.map((preset) => {
          const active = Math.abs(playbackRate - preset.rate) < 0.01;
          return (
            <button
              key={preset.rate}
              type="button"
              onClick={() => onChangeRate(preset.rate)}
              className={`min-h-[46px] px-2 py-1.5 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                active
                  ? 'btn-royal-glow text-white'
                  : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white/85'
              }`}
            >
              <span className="text-sm font-extrabold tabular-nums leading-tight">
                {preset.label}
              </span>
              <span className="text-[10px] font-semibold opacity-85 leading-tight">
                {preset.tag}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Music & Audio Mixer (Built-in Library + Upload + 2 Volume Sliders)
// ---------------------------------------------------------------------------
interface VideoAudioMixerToolProps {
  musicTrackId: string | null;
  musicTrackTitle: string;
  originalVolume: number;
  originalMuted: boolean;
  musicVolume: number;
  onSelectTrack: (trackId: string | null, title: string, customUrl?: string) => void;
  onChangeOriginalVolume: (vol: number) => void;
  onToggleOriginalMute: () => void;
  onChangeMusicVolume: (vol: number) => void;
}

export function VideoAudioMixerTool({
  musicTrackId,
  musicTrackTitle,
  originalVolume,
  originalMuted,
  musicVolume,
  onSelectTrack,
  onChangeOriginalVolume,
  onToggleOriginalMute,
  onChangeMusicVolume,
}: VideoAudioMixerToolProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const handleUploadCustomAudio = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|aac|ogg)$/i.test(file.name)) {
      setAudioError('Please choose a valid audio file (MP3, WAV, M4A).');
      e.target.value = '';
      return;
    }
    setAudioError(null);
    const cleanTitle = file.name.replace(/\.[^.]+$/, '') || 'Custom Audio';

    // Convert small files (< 3.5 MB) to DataURL so audio persists cleanly in published Feed/Stories
    if (file.size <= 3.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onSelectTrack('custom', cleanTitle, reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const objUrl = URL.createObjectURL(file);
      onSelectTrack('custom', cleanTitle, objUrl);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-2.5">
      {/* Trending Music Library + Upload Custom Audio */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => onSelectTrack(null, '')}
          className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
            musicTrackId === null
              ? 'btn-royal-glow'
              : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white/80'
          }`}
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>No Music</span>
        </button>

        {TRENDING_MUSIC_TRACKS.map((track) => {
          const active = musicTrackId === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrack(track.id, track.title)}
              className={`min-h-[42px] px-3 py-1.5 rounded-xl flex items-center gap-2 shrink-0 text-left transition-all cursor-pointer ${
                active
                  ? 'btn-royal-glow'
                  : 'bg-white/10 hover:bg-white/15 border border-white/10 text-white/85'
              }`}
            >
              <Disc3
                style={{ color: active ? '#FFFFFF' : track.accentColor }}
                className={`w-4 h-4 shrink-0 ${active ? 'animate-spin' : ''}`}
              />
              <div className="leading-tight">
                <p className="text-xs font-bold whitespace-nowrap">{track.title}</p>
                <p className="text-[10px] opacity-75 whitespace-nowrap">
                  {track.vibe} · {track.bpm} BPM
                </p>
              </div>
            </button>
          );
        })}

        <label className="min-h-[42px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap">
          <Upload className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            {musicTrackId === 'custom' && musicTrackTitle
              ? `Custom: ${musicTrackTitle.slice(0, 14)}`
              : 'Upload Audio'}
          </span>
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            onChange={handleUploadCustomAudio}
            className="sr-only"
          />
        </label>
      </div>

      {audioError && (
        <p className="text-[11px] font-semibold text-red-400">{audioError}</p>
      )}

      {/* Dual Independent Volume Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
        {/* Slider 1: Original Video Sound + 1-tap Mute */}
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5">
          <button
            type="button"
            onClick={onToggleOriginalMute}
            aria-label={originalMuted ? 'Unmute original video audio' : 'Mute original video audio'}
            className={`min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${
              originalMuted || originalVolume === 0
                ? 'bg-red-500/25 text-red-300 border border-red-400/40'
                : 'bg-blue-500/25 text-blue-300 border border-blue-400/40'
            }`}
          >
            {originalMuted || originalVolume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[11px] font-semibold mb-0.5">
              <span className="truncate text-white/85">Original Sound</span>
              <span className="tabular-nums text-white/75">
                {originalMuted ? 'Muted' : `${originalVolume}%`}
              </span>
            </div>
            <input
              type="range"
              aria-label="Original video sound volume"
              min={0}
              max={100}
              step={1}
              value={originalMuted ? 0 : originalVolume}
              onChange={(e) => onChangeOriginalVolume(parseInt(e.target.value, 10))}
              className="w-full h-1.5 accent-blue-500 cursor-pointer block"
            />
          </div>
        </div>

        {/* Slider 2: Background Music Volume */}
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5">
          <div className="min-h-[30px] min-w-[30px] rounded-lg bg-purple-500/25 text-purple-300 border border-purple-400/40 flex items-center justify-center shrink-0">
            <Music2 className="w-3.5 h-3.5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[11px] font-semibold mb-0.5">
              <span className="truncate text-white/85">
                {musicTrackId ? musicTrackTitle || 'Background Music' : 'Background Music'}
              </span>
              <span className="tabular-nums text-white/75">
                {musicTrackId ? `${musicVolume}%` : 'Off'}
              </span>
            </div>
            <input
              type="range"
              aria-label="Background music volume"
              min={0}
              max={100}
              step={1}
              disabled={!musicTrackId}
              value={musicVolume}
              onChange={(e) => onChangeMusicVolume(parseInt(e.target.value, 10))}
              className="w-full h-1.5 accent-purple-500 disabled:opacity-40 cursor-pointer block"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
