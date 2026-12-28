import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Pipette } from 'lucide-react';
import { hsvToHex, hexToRgba, parseColorToHsva } from '../types/editor';

interface SpectrumColorPickerProps {
  color: string;
  recentColors: string[];
  onChangeColor: (color: string) => void;
  onCommitRecent?: (color: string) => void;
}

const SCENE_EYEDROPPER_SWATCHES = [
  '#0D9488',
  '#38BDF8',
  '#FEF9C3',
  '#F59E0B',
  '#BE123C',
  '#9A3412',
  '#1E1B4B',
];

export function SpectrumColorPicker({
  color,
  recentColors,
  onChangeColor,
  onCommitRecent,
}: SpectrumColorPickerProps) {
  const parsed = useMemo(() => parseColorToHsva(color), [color]);
  const [hue, setHue] = useState(parsed.h);
  const [sat, setSat] = useState(parsed.s);
  const [val, setVal] = useState(parsed.v);
  const [alpha, setAlpha] = useState(parsed.a);
  const [hexDraft, setHexDraft] = useState(parsed.hex);

  useEffect(() => {
    const next = parseColorToHsva(color);
    setHue(next.h);
    setSat(next.s);
    setVal(next.v);
    setAlpha(next.a);
    setHexDraft(next.hex);
  }, [color]);

  const hueBarRef = useRef<HTMLDivElement>(null);

  const emitColor = (
    nextH: number,
    nextS: number,
    nextV: number,
    nextA: number,
    commitRecent = false
  ) => {
    const hex = hsvToHex(nextH, nextS, nextV);
    setHexDraft(hex);
    const out = nextA < 0.99 ? hexToRgba(hex, nextA) : hex;
    onChangeColor(out);
    if (commitRecent && onCommitRecent) {
      onCommitRecent(out);
    }
  };

  const updateHueFromPointer = (clientX: number, commit = false) => {
    if (!hueBarRef.current) return;
    const rect = hueBarRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const nextH = Math.round(ratio * 360);
    setHue(nextH);
    emitColor(nextH, sat, val, alpha, commit);
  };

  const handleHexChange = (value: string) => {
    setHexDraft(value);
    const clean = value.replace('#', '').trim();
    if (/^[0-9A-Fa-f]{6}$/.test(clean)) {
      const fullHex = `#${clean.toUpperCase()}`;
      const p = parseColorToHsva(fullHex);
      setHue(p.h);
      setSat(p.s);
      setVal(p.v);
      const out = alpha < 0.99 ? hexToRgba(fullHex, alpha) : fullHex;
      onChangeColor(out);
      onCommitRecent?.(out);
    }
  };

  const handleNativeEyedropper = async () => {
    const win = window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    };
    if (win.EyeDropper) {
      try {
        const dropper = new win.EyeDropper();
        const result = await dropper.open();
        if (result?.sRGBHex) {
          handleHexChange(result.sRGBHex);
        }
      } catch {
        // User cancelled eyedropper
      }
    }
  };

  const currentHex = hsvToHex(hue, sat, val);
  const previewCss = alpha < 0.99 ? hexToRgba(currentHex, alpha) : currentHex;

  return (
    <div className="mt-2 bg-[#F1F3FA] dark:bg-[#141821] border border-[#737786]/20 dark:border-[#C8CEE0]/14 rounded-2xl p-3 space-y-2.5">
      {/* Live Swatch + #HEX Input + Eyedropper & Scene Swatches */}
      <div className="flex items-center gap-2">
        <span
          style={{ backgroundColor: previewCss }}
          className="w-6 h-6 rounded-full border-2 border-white shrink-0 shadow"
        />
        <input
          type="text"
          value={hexDraft}
          maxLength={7}
          onChange={(e) => handleHexChange(e.target.value)}
          aria-label="HEX color code"
          className="w-[78px] bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/25 dark:border-[#C8CEE0]/15 rounded-full px-2.5 py-1 text-[11px] font-mono font-bold text-[#1A1C22] dark:text-[#F3F5FA] uppercase focus:outline-none focus:border-[#D91B42] dark:focus:border-[#FF4D6D]"
        />
        <button
          type="button"
          onClick={handleNativeEyedropper}
          title="Eyedropper color sampler"
          aria-label="Eyedropper color sampler"
          className="p-1.5 rounded-full bg-[#E3E7F2] dark:bg-[#222836] border border-[#737786]/20 dark:border-[#C8CEE0]/14 text-[#4A4E5C] dark:text-[#A8B0C2] hover:text-[#1A1C22] dark:hover:text-white shrink-0 active:scale-95 transition-transform"
        >
          <Pipette className="w-3.5 h-3.5" />
        </button>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {SCENE_EYEDROPPER_SWATCHES.map((sw) => (
            <button
              key={sw}
              type="button"
              aria-label={`Sample color ${sw}`}
              onClick={() => {
                const p = parseColorToHsva(sw);
                setHue(p.h);
                setSat(p.s);
                setVal(p.v);
                setAlpha(1);
                emitColor(p.h, p.s, p.v, 1, true);
              }}
              style={{ backgroundColor: sw }}
              className="w-4 h-4 rounded-full border border-white/40 shrink-0 hover:scale-110 transition-transform"
            />
          ))}
        </div>
      </div>

      {/* Smooth Rainbow Hue Spectrum Bar */}
      <div
        ref={hueBarRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateHueFromPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) updateHueFromPointer(e.clientX);
        }}
        onPointerUp={(e) => updateHueFromPointer(e.clientX, true)}
        style={{
          background:
            'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
        }}
        className="relative h-3.5 rounded-full cursor-pointer touch-none"
      >
        <span
          style={{
            left: `${(hue / 360) * 100}%`,
            backgroundColor: hsvToHex(hue, 1, 1),
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white shadow pointer-events-none"
        />
      </div>

      {/* Saturation, Brightness & Opacity Sliders */}
      <div className="grid grid-cols-3 gap-2">
        <label className="block">
          <div className="flex justify-between text-[10px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-0.5">
            <span>Sat</span>
            <span className="font-mono text-[#1A1C22] dark:text-[#F3F5FA]">{Math.round(sat * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={sat}
            onChange={(e) => {
              const sNext = Number(e.target.value);
              setSat(sNext);
              emitColor(hue, sNext, val, alpha);
            }}
            onMouseUp={() => emitColor(hue, sat, val, alpha, true)}
            onTouchEnd={() => emitColor(hue, sat, val, alpha, true)}
            className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
          />
        </label>

        <label className="block">
          <div className="flex justify-between text-[10px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-0.5">
            <span>Bright</span>
            <span className="font-mono text-[#1A1C22] dark:text-[#F3F5FA]">{Math.round(val * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={val}
            onChange={(e) => {
              const vNext = Number(e.target.value);
              setVal(vNext);
              emitColor(hue, sat, vNext, alpha);
            }}
            onMouseUp={() => emitColor(hue, sat, val, alpha, true)}
            onTouchEnd={() => emitColor(hue, sat, val, alpha, true)}
            className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
          />
        </label>

        <label className="block">
          <div className="flex justify-between text-[10px] text-[#4A4E5C] dark:text-[#A8B0C2] mb-0.5">
            <span>Alpha</span>
            <span className="font-mono text-[#1A1C22] dark:text-[#F3F5FA]">{Math.round(alpha * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.02}
            value={alpha}
            onChange={(e) => {
              const aNext = Number(e.target.value);
              setAlpha(aNext);
              emitColor(hue, sat, val, aNext);
            }}
            onMouseUp={() => emitColor(hue, sat, val, alpha, true)}
            onTouchEnd={() => emitColor(hue, sat, val, alpha, true)}
            className="w-full accent-[#D91B42] dark:accent-[#FF4D6D] h-1.5 bg-[#DAE0EE] dark:bg-[#2B3244] rounded-full cursor-pointer"
          />
        </label>
      </div>

      {/* Recent Colors Row */}
      {recentColors.length > 0 && (
        <div className="flex items-center gap-2 pt-0.5">
          <span className="text-[10px] text-[#4A4E5C] dark:text-[#A8B0C2] shrink-0">Recent</span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {recentColors.map((rc, idx) => (
              <button
                key={`${rc}-${idx}`}
                type="button"
                aria-label={`Recent color ${rc}`}
                onClick={() => {
                  const p = parseColorToHsva(rc);
                  setHue(p.h);
                  setSat(p.s);
                  setVal(p.v);
                  setAlpha(p.a);
                  setHexDraft(p.hex);
                  onChangeColor(rc);
                }}
                style={{ backgroundColor: rc }}
                className="w-4 h-4 rounded-full border border-white/40 shrink-0 hover:scale-110 transition-transform"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
