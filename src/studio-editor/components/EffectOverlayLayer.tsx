import React from 'react';
import { EffectId, formatTime } from '../types/editor';

interface EffectOverlayLayerProps {
  effectId?: EffectId | null;
  mediaSrc?: string;
  currentTime?: number;
  compact?: boolean;
}

export function EffectOverlayLayer({
  effectId,
  mediaSrc,
  currentTime = 0,
  compact = false,
}: EffectOverlayLayerProps) {
  if (!effectId || effectId === 'none') return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
      {effectId === 'curtain_open' && (
        <>
          <div className="fx-overlay-curtain-open-l absolute inset-y-0 left-0 w-1/2 bg-[#090B10]/90 border-r border-white/15" />
          <div className="fx-overlay-curtain-open-r absolute inset-y-0 right-0 w-1/2 bg-[#090B10]/90 border-l border-white/15" />
        </>
      )}

      {effectId === 'curtain_close' && (
        <>
          <div className="fx-overlay-curtain-close-l absolute inset-y-0 left-0 w-1/2 bg-[#090B10]/90 border-r border-white/15" />
          <div className="fx-overlay-curtain-close-r absolute inset-y-0 right-0 w-1/2 bg-[#090B10]/90 border-l border-white/15" />
        </>
      )}

      {effectId === 'dip_black' && (
        <div className="fx-overlay-dip absolute inset-0 bg-black" />
      )}

      {effectId === 'dip_white' && (
        <div className="fx-overlay-dip absolute inset-0 bg-white" />
      )}

      {effectId === 'flash_white' && (
        <div className="fx-overlay-flash absolute inset-0 bg-white" />
      )}

      {effectId === 'dreamy_mist' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.22), rgba(236,72,153,0.12) 55%, rgba(139,92,246,0.22) 100%)',
          }}
        />
      )}

      {effectId === 'vignette' && (
        <div className="absolute inset-0 shadow-[inset_0_0_56px_rgba(0,0,0,0.86)]" />
      )}

      {effectId === 'ripple_dissolve' && (
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.14) 0px, transparent 10px, rgba(56,189,248,0.1) 18px)',
          }}
        />
      )}

      {effectId === 'pixel_dissolve' && (
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: compact ? '8px 8px' : '12px 12px',
          }}
        />
      )}

      {effectId === 'rgb_split' && (
        <>
          <div className="absolute inset-0 bg-rose-500/15 translate-x-[2px] mix-blend-screen" />
          <div className="absolute inset-0 bg-cyan-400/15 -translate-x-[2px] mix-blend-screen" />
        </>
      )}

      {effectId === 'vhs' && (
        <div className="effect-vhs absolute inset-0 border-2 border-rose-500/35 p-2.5">
          {!compact && (
            <span className="font-mono text-[10px] font-bold text-rose-400 drop-shadow">
              REC • {formatTime(currentTime)}
            </span>
          )}
        </div>
      )}

      {effectId === 'old_film_grain' && (
        <>
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,244,214,0.22) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.28) 1px, transparent 0)',
              backgroundSize: '14px 14px',
              backgroundPosition: '0 0, 7px 7px',
            }}
          />
          <div className="absolute inset-0 shadow-[inset_0_0_46px_rgba(32,20,8,0.75)]" />
        </>
      )}

      {effectId === 'cinema_letterbox' && (
        <>
          <div className="absolute inset-x-0 top-0 h-[12%] bg-black" />
          <div className="absolute inset-x-0 bottom-0 h-[12%] bg-black" />
        </>
      )}

      {effectId === 'neon_edge_glow' && (
        <div className="fx-overlay-neon absolute inset-0 border-2 border-[#EC4899]/75" />
      )}

      {effectId === 'tv_static' && (
        <div
          className="absolute inset-0 opacity-40 mix-blend-screen"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.25) 0px, rgba(0,0,0,0.4) 2px, rgba(255,255,255,0.16) 3px)',
          }}
        />
      )}

      {effectId === 'mirror_split' && mediaSrc && (
        <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden border-l border-white/30">
          <img
            src={mediaSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="w-[200%] max-w-none h-full object-cover -scale-x-100 -translate-x-1/2 opacity-90"
          />
        </div>
      )}

      {effectId === 'kaleidoscope' && mediaSrc && (
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 opacity-45 mix-blend-screen">
          <img src={mediaSrc} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
          <img src={mediaSrc} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover -scale-x-100" />
          <img src={mediaSrc} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover -scale-y-100" />
          <img src={mediaSrc} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover -scale-x-100 -scale-y-100" />
        </div>
      )}

      {effectId === 'sparkle' && (
        <>
          <span className="sparkle-item absolute top-5 left-5 text-amber-300 text-xl">✦</span>
          <span className="sparkle-item absolute top-16 right-6 text-white text-lg">✧</span>
          <span className="sparkle-item absolute bottom-14 left-8 text-amber-200 text-xl">✦</span>
          <span className="sparkle-item absolute bottom-20 right-5 text-white text-base">✦</span>
        </>
      )}

      {effectId === 'floating_bokeh' && (
        <>
          <span className="fx-overlay-bokeh absolute top-6 left-5 w-11 h-11 rounded-full bg-pink-300/35 blur-[2px] border border-white/25" />
          <span className="fx-overlay-bokeh absolute top-1/3 right-6 w-14 h-14 rounded-full bg-amber-200/30 blur-[2px] border border-white/20" />
          <span className="fx-overlay-bokeh absolute bottom-12 left-1/4 w-9 h-9 rounded-full bg-violet-300/35 blur-[1.5px] border border-white/25" />
          <span className="fx-overlay-bokeh absolute bottom-16 right-8 w-8 h-8 rounded-full bg-white/30 blur-[1.5px]" />
        </>
      )}

      {effectId === 'sun_flare' && (
        <div
          className="fx-overlay-sunflare absolute -inset-8"
          style={{
            background:
              'radial-gradient(circle at 24% 24%, rgba(255,246,196,0.72), rgba(251,191,36,0.28) 28%, transparent 62%)',
          }}
        />
      )}

      {effectId === 'prism_rainbow' && (
        <div
          className="fx-overlay-sunflare absolute -inset-4 mix-blend-screen opacity-65"
          style={{
            background:
              'linear-gradient(125deg, rgba(236,72,153,0.35), rgba(251,191,36,0.3), rgba(52,211,153,0.28), rgba(56,189,248,0.35), rgba(168,85,247,0.35))',
          }}
        />
      )}

      {effectId === 'raindrops' && (
        <div
          className="fx-overlay-rain absolute -inset-y-8 inset-x-0 opacity-65"
          style={{
            backgroundImage:
              'repeating-linear-gradient(104deg, transparent 0px, transparent 14px, rgba(186,230,253,0.45) 14px, rgba(186,230,253,0.45) 15.5px)',
          }}
        />
      )}

      {effectId === 'snowfall' && (
        <div
          className="fx-overlay-snow absolute -inset-6 opacity-85"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255,255,255,0.92) 2px, transparent 2.5px), radial-gradient(circle, rgba(224,242,254,0.8) 1.5px, transparent 2px)',
            backgroundSize: '34px 34px, 24px 24px',
            backgroundPosition: '0 0, 14px 16px',
          }}
        />
      )}

      {effectId === 'fire_embers' && (
        <div
          className="fx-overlay-ember absolute -inset-4"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(251,146,60,0.95) 2px, transparent 3px), radial-gradient(circle, rgba(250,204,21,0.85) 1.5px, transparent 2.5px)',
            backgroundSize: '28px 34px, 40px 44px',
            backgroundPosition: '6px 10px, 20px 22px',
          }}
        />
      )}

      {effectId === 'soft_glow' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(255,235,205,0.24), rgba(236,72,153,0.12) 70%, transparent 100%)',
          }}
        />
      )}

      {effectId === 'spotlight' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, transparent 24%, rgba(0,0,0,0.78) 72%)',
          }}
        />
      )}

      {effectId === 'strobe_flash' && (
        <div className="fx-overlay-strobe absolute inset-0 bg-white mix-blend-overlay" />
      )}
    </div>
  );
}
