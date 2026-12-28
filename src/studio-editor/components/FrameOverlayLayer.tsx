import React, { memo } from 'react';
import { AnimatedFramePreset } from '../types/editor';

interface FrameOverlayLayerProps {
  frame?: AnimatedFramePreset | null;
  compact?: boolean;
}

const LIGHT_POSITIONS = [6, 18, 30, 44, 58, 72, 86, 94];
const FLOWER_LEFT = [5, 14, 26, 38, 52, 66, 79, 91];
const NEON_BULB_SLOTS = Array.from({ length: 8 }, (_, i) => i);
const FIREFLY_SPOTS = [
  { x: 14, y: 24, delay: '0s', size: 7 },
  { x: 84, y: 20, delay: '0.7s', size: 8 },
  { x: 12, y: 66, delay: '1.3s', size: 6 },
  { x: 86, y: 62, delay: '0.4s', size: 7 },
  { x: 24, y: 82, delay: '1.7s', size: 6 },
  { x: 76, y: 80, delay: '1.0s', size: 8 },
];

type FlowerBotanicalKind = 'rose' | 'marigold' | 'sakura';

function resolveFlowerKind(frame: AnimatedFramePreset): FlowerBotanicalKind {
  const key = `${frame.id} ${frame.name} ${(frame.emojis || []).join('')}`.toLowerCase();
  if (key.includes('marigold') || key.includes('genda') || key.includes('sunburst') || key.includes('🌼') || key.includes('🌻')) {
    return 'marigold';
  }
  if (key.includes('sakura') || key.includes('cherry') || key.includes('lotus') || key.includes('🌸') || key.includes('🪷')) {
    return 'sakura';
  }
  return 'rose';
}

const RealSvgPetal: React.FC<{
  kind: FlowerBotanicalKind;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  size: number;
  variant: number;
}> = ({ kind, primaryColor, secondaryColor, accentColor, size, variant }) => {
  if (kind === 'marigold') {
    const c1 = variant % 2 === 0 ? primaryColor : secondaryColor;
    const c2 = variant % 2 === 0 ? secondaryColor : accentColor;
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="block">
        <circle cx="12" cy="12" r="9.5" fill={c1} opacity="0.92" />
        <path
          d="M12 2 L14.5 5.8 L18.8 4.2 L18.2 8.8 L22 11.2 L18.5 14 L19.8 18.4 L15.2 18 L12.5 21.8 L9.6 18.2 L5.1 19 L6 14.4 L2.2 12 L5.8 9.2 L4.6 4.8 L9.2 5.6 Z"
          fill={c2}
          opacity="0.9"
        />
        <circle cx="12" cy="12" r="4" fill="#9A3412" opacity="0.72" />
        <circle cx="11.2" cy="11.2" r="2" fill="#FEF08A" opacity="0.8" />
      </svg>
    );
  }

  if (kind === 'sakura') {
    const fillCol = variant % 2 === 0 ? '#F9A8D4' : primaryColor;
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className="block">
        <path
          d="M12 21 C7 17 4.5 11.5 6.5 6.5 C8 3.2 10.6 3.2 12 6 C13.4 3.2 16 3.2 17.5 6.5 C19.5 11.5 17 17 12 21 Z"
          fill={fillCol}
          opacity="0.94"
        />
        <path
          d="M12 19 C9.5 15.5 8.5 11.5 9.8 8.2 C10.8 10 13.2 10 14.2 8.2 C15.5 11.5 14.5 15.5 12 19 Z"
          fill={accentColor}
          opacity="0.55"
        />
      </svg>
    );
  }

  // Rich velvet rose petal
  const baseCol = variant % 2 === 0 ? primaryColor : secondaryColor;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="block">
      <path
        d="M12 21.5 C6.2 18 3.8 12.2 6.2 6.8 C8.2 2.4 13.8 2 17 5.5 C20.2 9 18.8 16.8 12 21.5 Z"
        fill={baseCol}
        opacity="0.94"
      />
      <path
        d="M12.2 19.2 C9 15.6 8 10.8 10.4 6.8 C12.4 4.8 15.4 5.8 15.6 9.2 C15.8 13.2 14.2 16.8 12.2 19.2 Z"
        fill={accentColor}
        opacity="0.34"
      />
    </svg>
  );
};

/**
 * Lightweight 60fps grid thumbnail card for the Animated Frames drawer.
 * Uses pure GPU-friendly borders, radial gradients, and a small inline SVG accent
 * instead of heavy <img /> copies or 25-node particle DOM trees per card.
 */
export const FrameThumbnailCard = memo(
  ({
    preset,
    isApplied,
    onSelect,
  }: {
    preset: AnimatedFramePreset;
    isApplied: boolean;
    onSelect: (preset: AnimatedFramePreset) => void;
  }) => {
    const borderCss: React.CSSProperties =
      preset.borderStyle === 'dashed'
        ? { border: `2px dashed ${preset.primaryColor}` }
        : preset.borderStyle === 'double'
        ? { border: `3px double ${preset.primaryColor}` }
        : { border: `2px solid ${preset.primaryColor}` };

    return (
      <button
        type="button"
        onClick={() => onSelect(preset)}
        className={`frame-thumb-card group rounded-2xl p-1.5 bg-[#2A2A2D] border text-left transition-transform duration-150 active:scale-95 ${
          isApplied
            ? 'border-amber-400 ring-1 ring-amber-400/70'
            : 'border-white/10 hover:border-white/30'
        }`}
      >
        <div
          style={{
            background: `linear-gradient(155deg, ${preset.primaryColor}24 0%, #14161F 48%, ${preset.secondaryColor}28 100%)`,
          }}
          className="relative aspect-[3/4] rounded-xl overflow-hidden flex items-center justify-center"
        >
          {/* Outer Border Swatch */}
          <div style={borderCss} className="absolute inset-1 rounded-lg opacity-90 pointer-events-none" />
          <div
            style={{ borderColor: preset.accentColor }}
            className="absolute inset-2 rounded-md border opacity-45 pointer-events-none"
          />

          {/* Style-Specific Lightweight Swatch Art */}
          {preset.styleType === 'smoke' && (
            <>
              <div
                style={{
                  background: `radial-gradient(ellipse at 50% 95%, ${preset.primaryColor}99 0%, ${preset.secondaryColor}44 45%, transparent 76%)`,
                }}
                className="absolute inset-x-0 bottom-0 h-3/5 pointer-events-none"
              />
              <div
                style={{
                  background: `radial-gradient(ellipse at 25% 18%, ${preset.accentColor}55 0%, transparent 65%)`,
                }}
                className="absolute inset-0 pointer-events-none"
              />
              <span className="relative text-2xl opacity-90 select-none">🌫️</span>
            </>
          )}

          {preset.styleType === 'lightning' && (
            <>
              <svg
                viewBox="0 0 80 106"
                className="absolute inset-0 w-full h-full pointer-events-none"
                fill="none"
              >
                <polyline
                  points="14,6 24,26 16,32 28,54"
                  stroke={preset.primaryColor}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.85"
                />
                <polyline
                  points="14,6 24,26 16,32 28,54"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points="66,44 54,66 62,72 50,98"
                  stroke={preset.secondaryColor}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.85"
                />
                <polyline
                  points="66,44 54,66 62,72 50,98"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="relative text-xl select-none">⚡</span>
            </>
          )}

          {preset.styleType === 'flowers' && (
            <>
              <div className="absolute top-2.5 inset-x-2.5 flex justify-between text-xs pointer-events-none">
                <span>{preset.emojis[0] || '🌹'}</span>
                <span>{preset.emojis[1] || '🌺'}</span>
              </div>
              <div className="relative z-10">
                <RealSvgPetal
                  kind={resolveFlowerKind(preset)}
                  primaryColor={preset.primaryColor}
                  secondaryColor={preset.secondaryColor}
                  accentColor={preset.accentColor}
                  size={28}
                  variant={0}
                />
              </div>
              <div className="absolute bottom-2.5 inset-x-2.5 flex justify-between text-xs pointer-events-none">
                <span>{preset.emojis[1] || '🌼'}</span>
                <span>{preset.emojis[0] || '🌹'}</span>
              </div>
            </>
          )}

          {preset.styleType === 'lights' && (
            <>
              <div className="absolute top-2.5 inset-x-3 flex justify-between pointer-events-none">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    style={{ backgroundColor: i % 2 === 0 ? preset.primaryColor : preset.accentColor }}
                    className="w-2 h-2 rounded-full opacity-95"
                  />
                ))}
              </div>
              <div
                style={{
                  background: `radial-gradient(circle, ${preset.primaryColor}45 0%, transparent 65%)`,
                }}
                className="w-12 h-12 rounded-full flex items-center justify-center"
              >
                <span className="text-xl select-none">{preset.emojis[0] || '✨'}</span>
              </div>
            </>
          )}

          {preset.styleType === 'neon' && (
            <>
              <div className="absolute left-2.5 inset-y-4 flex flex-col justify-between pointer-events-none">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{ backgroundColor: i % 2 === 0 ? preset.primaryColor : preset.secondaryColor }}
                    className="w-1.5 h-1.5 rounded-full"
                  />
                ))}
              </div>
              <div className="absolute right-2.5 inset-y-4 flex flex-col justify-between pointer-events-none">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{ backgroundColor: i % 2 === 0 ? preset.secondaryColor : preset.accentColor }}
                    className="w-1.5 h-1.5 rounded-full"
                  />
                ))}
              </div>
              <span className="text-xl select-none">{preset.emojis[0] || '🌈'}</span>
            </>
          )}

          {preset.styleType === 'festival' && (
            <>
              <div
                style={{ borderColor: preset.secondaryColor }}
                className="absolute inset-3 border border-dashed rounded-md opacity-70 pointer-events-none"
              />
              <span className="text-2xl select-none">{preset.emojis[0] || '🪔'}</span>
            </>
          )}

          {isApplied && (
            <span className="absolute top-2 right-2 z-20 w-5 h-5 rounded-full bg-amber-400 text-black flex items-center justify-center text-[11px] font-black">
              ✓
            </span>
          )}
        </div>

        <div className="pt-1.5 px-0.5">
          <div className="text-[10.5px] font-bold text-white truncate">{preset.name}</div>
          <div className="text-[9.5px] text-[#8E8E93] capitalize truncate">
            {preset.styleType} · {preset.speed}
          </div>
        </div>
      </button>
    );
  }
);

export const FrameOverlayLayer: React.FC<FrameOverlayLayerProps> = ({
  frame,
  compact = false,
}) => {
  if (!frame) return null;

  const {
    styleType,
    primaryColor,
    secondaryColor,
    accentColor,
    emojis,
    borderStyle,
    speed,
    thickness,
  } = frame;

  const borderPx = compact ? Math.max(2, thickness - 1) : thickness + 1;
  const fallClass =
    speed === 'fast'
      ? 'frame-anim-fall-fast'
      : speed === 'slow'
      ? 'frame-anim-fall-slow'
      : 'frame-anim-fall-med';
  const petalClass =
    speed === 'fast'
      ? 'frame-anim-petal-fast'
      : speed === 'slow'
      ? 'frame-anim-petal-slow'
      : 'frame-anim-petal-med';
  const smokeClass =
    speed === 'fast'
      ? 'frame-anim-smoke-fast'
      : speed === 'slow'
      ? 'frame-anim-smoke-slow'
      : 'frame-anim-smoke-med';

  const flowerKind = styleType === 'flowers' ? resolveFlowerKind(frame) : 'rose';

  const baseFrameStyle: React.CSSProperties =
    borderStyle === 'double'
      ? {
          borderStyle: 'double',
          borderWidth: `${borderPx + 2}px`,
          borderColor: primaryColor,
          boxShadow: `inset 0 0 ${compact ? 10 : 18}px ${secondaryColor}88, 0 0 ${compact ? 8 : 16}px ${primaryColor}88`,
        }
      : borderStyle === 'dashed'
      ? {
          borderStyle: 'dashed',
          borderWidth: `${borderPx}px`,
          borderColor: primaryColor,
          boxShadow: `inset 0 0 ${compact ? 8 : 16}px ${secondaryColor}70`,
        }
      : borderStyle === 'ornate'
      ? {
          borderStyle: 'solid',
          borderWidth: `${borderPx}px`,
          borderColor: primaryColor,
          boxShadow: `inset 0 0 0 3px ${secondaryColor}99, inset 0 0 ${compact ? 12 : 24}px ${accentColor}77, 0 0 ${compact ? 10 : 20}px ${primaryColor}99`,
        }
      : {
          borderStyle: 'solid',
          borderWidth: `${borderPx}px`,
          borderColor: primaryColor,
          boxShadow: `inset 0 0 ${compact ? 10 : 22}px ${secondaryColor}90, 0 0 ${compact ? 8 : 18}px ${primaryColor}99`,
        };

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-[inherit] ${
        styleType === 'festival' ? 'frame-anim-gold' : ''
      }`}
    >
      {/* Gradient Outer Accent Trim */}
      <div
        style={{
          ...baseFrameStyle,
          background:
            borderStyle === 'gradient'
              ? `linear-gradient(135deg, ${primaryColor}22, transparent 28%, transparent 72%, ${secondaryColor}22)`
              : undefined,
        }}
        className="absolute inset-0 rounded-[inherit]"
      />

      {/* Inner Hairline Ring */}
      <div
        style={{ borderColor: accentColor }}
        className="absolute inset-[5px] border opacity-55 rounded-[inherit]"
      />

      {/* 1. Smoke & Mystical Fog */}
      {styleType === 'smoke' && (
        <>
          {/* Rising Swirling Mist Plumes from Bottom */}
          <div
            style={{
              background: `radial-gradient(ellipse 85% 65% at 28% 92%, ${primaryColor}9E 0%, ${secondaryColor}4D 45%, transparent 78%)`,
            }}
            className={`absolute -inset-x-6 bottom-0 h-[56%] ${smokeClass}`}
          />
          <div
            style={{
              background: `radial-gradient(ellipse 80% 60% at 74% 96%, ${accentColor}90 0%, ${primaryColor}45 48%, transparent 78%)`,
              animationDelay: '1.3s',
            }}
            className={`absolute -inset-x-6 bottom-0 h-[52%] ${smokeClass}`}
          />
          {/* Left & Right Curling Edge Fog */}
          <div
            style={{
              background: `radial-gradient(ellipse 75% 55% at 6% 45%, ${primaryColor}6E 0%, ${secondaryColor}26 52%, transparent 80%)`,
            }}
            className="absolute inset-y-0 left-0 w-[42%] frame-anim-smoke-drift"
          />
          <div
            style={{
              background: `radial-gradient(ellipse 75% 55% at 94% 38%, ${accentColor}66 0%, ${primaryColor}24 52%, transparent 80%)`,
              animationDelay: '1.8s',
            }}
            className="absolute inset-y-0 right-0 w-[42%] frame-anim-smoke-drift"
          />
          {/* Subtle Top Ethereal Haze */}
          <div
            style={{
              background: `radial-gradient(ellipse 90% 55% at 50% 4%, ${primaryColor}58 0%, transparent 76%)`,
              animationDelay: '0.8s',
            }}
            className={`absolute inset-x-0 top-0 h-[28%] ${smokeClass}`}
          />
        </>
      )}

      {/* 2. Lightning & Thunder */}
      {styleType === 'lightning' && (
        <>
          {/* Border Electric Flash Rim */}
          <div
            style={{
              boxShadow: `inset 0 0 28px ${primaryColor}AA, inset 0 0 60px ${secondaryColor}55`,
            }}
            className="absolute inset-0 rounded-[inherit] frame-anim-bolt-rim"
          />
          {/* Multi-Branch SVG Lightning Bolts along Edges */}
          <svg
            viewBox="0 0 300 400"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
            fill="none"
          >
            {/* Top-Left Forked Strike */}
            <g className="frame-anim-bolt-a">
              <polyline
                points="18,4 38,44 24,54 50,104 34,116 56,162"
                stroke={primaryColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.55"
              />
              <polyline
                points="18,4 38,44 24,54 50,104 34,116 56,162"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="38,44 64,64 56,82"
                stroke={accentColor}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />
            </g>

            {/* Right-Edge Jagged Strike */}
            <g className="frame-anim-bolt-b">
              <polyline
                points="286,38 256,84 274,98 244,154 264,168 238,224"
                stroke={secondaryColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.6"
              />
              <polyline
                points="286,38 256,84 274,98 244,154 264,168 238,224"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="256,84 232,102 240,122"
                stroke={primaryColor}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.9"
              />
            </g>

            {/* Bottom Corner Arc Strike */}
            <g className="frame-anim-bolt-a" style={{ animationDelay: '1.15s' }}>
              <polyline
                points="24,394 48,348 32,336 62,292"
                stroke={primaryColor}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.55"
              />
              <polyline
                points="24,394 48,348 32,336 62,292"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points="278,392 248,342 266,326 238,278"
                stroke={secondaryColor}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.55"
              />
              <polyline
                points="278,392 248,342 266,326 238,278"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </>
      )}

      {/* Corner Ornaments (skipped for pure smoke so mist edges look natural) */}
      {styleType !== 'smoke' &&
        (['top-1 left-1', 'top-1 right-1', 'bottom-1 left-1', 'bottom-1 right-1'] as const).map(
          (pos, idx) => (
            <span
              key={`corner-${idx}`}
              style={{ textShadow: `0 0 8px ${primaryColor}` }}
              className={`absolute ${pos} leading-none frame-anim-twinkle ${
                compact ? 'text-[10px]' : 'text-sm'
              }`}
            >
              {emojis[idx % emojis.length]}
            </span>
          )
        )}

      {/* 3. Royal Lights, Fairy Garland & Fireflies */}
      {styleType === 'lights' && (
        <>
          {/* Top Fairy Garland */}
          <div className="absolute top-1.5 inset-x-3 flex items-center justify-between">
            {LIGHT_POSITIONS.slice(0, compact ? 5 : 8).map((_, idx) => (
              <span
                key={`top-bulb-${idx}`}
                style={{
                  backgroundColor: idx % 2 === 0 ? primaryColor : accentColor,
                  boxShadow: `0 0 8px ${primaryColor}, 0 0 14px ${secondaryColor}`,
                  animationDelay: `${(idx * 0.22).toFixed(2)}s`,
                }}
                className={`rounded-full frame-anim-bulb ${compact ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
              />
            ))}
          </div>
          {/* Floating Glowing Fireflies */}
          {FIREFLY_SPOTS.slice(0, compact ? 3 : 6).map((ff, idx) => (
            <span
              key={`firefly-${idx}`}
              style={{
                left: `${ff.x}%`,
                top: `${ff.y}%`,
                width: `${compact ? 5 : ff.size}px`,
                height: `${compact ? 5 : ff.size}px`,
                backgroundColor: accentColor,
                boxShadow: `0 0 10px ${primaryColor}, 0 0 18px ${secondaryColor}`,
                animationDelay: ff.delay,
              }}
              className="absolute rounded-full frame-anim-firefly"
            />
          ))}
          {/* Cascading Falling Sparks along Frame Perimeter */}
          <div className="absolute inset-0">
            {LIGHT_POSITIONS.slice(0, compact ? 5 : 8).map((leftPct, idx) => (
              <span
                key={`spark-${idx}`}
                style={{
                  left: `${leftPct}%`,
                  animationDelay: `${(idx * 0.42).toFixed(2)}s`,
                  textShadow: `0 0 8px ${primaryColor}`,
                }}
                className={`absolute top-0 ${fallClass} ${compact ? 'text-[10px]' : 'text-xs'}`}
              >
                {emojis[idx % emojis.length]}
              </span>
            ))}
          </div>
        </>
      )}

      {/* 4. Realistic Showering Flowers & Petals */}
      {styleType === 'flowers' && (
        <>
          <div className="absolute inset-0">
            {FLOWER_LEFT.slice(0, compact ? 5 : 8).map((leftPct, idx) => (
              <div
                key={`petal-${idx}`}
                style={{
                  left: `${leftPct}%`,
                  animationDelay: `${(idx * 0.48).toFixed(2)}s`,
                  filter: `drop-shadow(0 3px 4px rgba(0,0,0,0.45))`,
                }}
                className={`absolute top-0 ${petalClass}`}
              >
                <RealSvgPetal
                  kind={flowerKind}
                  primaryColor={primaryColor}
                  secondaryColor={secondaryColor}
                  accentColor={accentColor}
                  size={compact ? 11 : idx % 3 === 0 ? 19 : 15}
                  variant={idx}
                />
              </div>
            ))}
          </div>
          {/* Lush Bottom Blossom Garland */}
          <div className="absolute bottom-1 inset-x-4 flex items-center justify-around opacity-95">
            {Array.from({ length: compact ? 4 : 6 }).map((_, idx) => (
              <div
                key={`fl-btm-${idx}`}
                className="frame-anim-twinkle"
                style={{ animationDelay: `${(idx * 0.28).toFixed(2)}s` }}
              >
                <RealSvgPetal
                  kind={flowerKind}
                  primaryColor={primaryColor}
                  secondaryColor={secondaryColor}
                  accentColor={accentColor}
                  size={compact ? 10 : 16}
                  variant={idx + 1}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {/* 5. Up-Down Neon & Party Lights */}
      {styleType === 'neon' && (
        <>
          <div className="absolute left-1 inset-y-3 flex flex-col items-center justify-between frame-anim-neon-ud">
            {NEON_BULB_SLOTS.slice(0, compact ? 5 : 8).map((slot) => (
              <span
                key={`neon-l-${slot}`}
                style={{
                  backgroundColor: slot % 2 === 0 ? primaryColor : secondaryColor,
                  boxShadow: `0 0 10px ${slot % 2 === 0 ? primaryColor : secondaryColor}`,
                  animationDelay: `${(slot * 0.14).toFixed(2)}s`,
                }}
                className={`rounded-full frame-anim-bulb ${compact ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
              />
            ))}
          </div>
          <div
            style={{ animationDelay: '0.75s' }}
            className="absolute right-1 inset-y-3 flex flex-col items-center justify-between frame-anim-neon-ud"
          >
            {NEON_BULB_SLOTS.slice(0, compact ? 5 : 8).map((slot) => (
              <span
                key={`neon-r-${slot}`}
                style={{
                  backgroundColor: slot % 2 === 0 ? secondaryColor : accentColor,
                  boxShadow: `0 0 10px ${slot % 2 === 0 ? secondaryColor : accentColor}`,
                  animationDelay: `${(slot * 0.14 + 0.3).toFixed(2)}s`,
                }}
                className={`rounded-full frame-anim-bulb ${compact ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
              />
            ))}
          </div>
          <div className="absolute top-1 inset-x-4 flex items-center justify-between">
            {NEON_BULB_SLOTS.slice(0, compact ? 4 : 6).map((slot) => (
              <span
                key={`neon-t-${slot}`}
                style={{
                  backgroundColor: slot % 2 === 0 ? accentColor : primaryColor,
                  boxShadow: `0 0 8px ${primaryColor}`,
                  animationDelay: `${(slot * 0.18).toFixed(2)}s`,
                }}
                className={`rounded-full frame-anim-bulb ${compact ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
              />
            ))}
          </div>
        </>
      )}

      {/* 6. Golden & Festival Borders */}
      {styleType === 'festival' && (
        <>
          <div
            style={{ borderColor: secondaryColor }}
            className="absolute inset-2 border border-dashed opacity-75 rounded-[inherit]"
          />
          <div className="absolute top-1 inset-x-6 flex items-center justify-around">
            {Array.from({ length: compact ? 3 : 5 }).map((_, idx) => (
              <span
                key={`fest-top-${idx}`}
                style={{ animationDelay: `${(idx * 0.25).toFixed(2)}s` }}
                className={`frame-anim-twinkle ${compact ? 'text-[9px]' : 'text-xs'}`}
              >
                {emojis[idx % emojis.length]}
              </span>
            ))}
          </div>
          <div className="absolute bottom-1 inset-x-6 flex items-center justify-around">
            {Array.from({ length: compact ? 3 : 5 }).map((_, idx) => (
              <span
                key={`fest-btm-${idx}`}
                style={{ animationDelay: `${(idx * 0.25 + 0.2).toFixed(2)}s` }}
                className={`frame-anim-twinkle ${compact ? 'text-[9px]' : 'text-xs'}`}
              >
                {emojis[(idx + 1) % emojis.length]}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
