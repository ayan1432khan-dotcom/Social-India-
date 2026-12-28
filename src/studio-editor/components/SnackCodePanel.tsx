import { useState } from 'react';
import { Copy, Check, Download, Code2, Smartphone } from 'lucide-react';
import rnAppCode from '../../App.js?raw';
import { EditorState, formatTime } from '../types/editor';
import { ThemeToggle } from './ThemeToggle';

interface SnackCodePanelProps {
  editorState: EditorState;
  skipEditMode: boolean;
}

export function SnackCodePanel({ editorState, skipEditMode }: SnackCodePanelProps) {
  const [activeTab, setActiveTab] = useState<'code' | 'summary'>('code');
  const [copied, setCopied] = useState(false);

  const totalDuration = editorState.clips.reduce(
    (sum, c) => sum + Math.max(0.5, c.trimEnd - c.trimStart),
    0
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rnAppCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([rnAppCode], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'App.js';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <aside className="flex flex-col h-full bg-white dark:bg-[#151922] border border-[#E6E8F0] dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-sm dark:shadow-none transition-colors">
      {/* Studio Companion Header */}
      <div className="px-5 py-4 border-b border-[#E6E8F0] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-base font-extrabold text-[#111827] dark:text-[#F8FAFC] tracking-tight">
            Pro Video & Photo Editor Studio
          </h1>
          <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
            Expo Snack single-file App.js · Standalone MediaEditorStudio
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle showLabel />

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied App.js' : 'Copy App.js'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#F6F7FB] dark:bg-[#1C222E] border border-[#E6E8F0] dark:border-white/[0.1] hover:border-indigo-400 text-[#111827] dark:text-zinc-100 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="px-5 py-2.5 border-b border-[#E6E8F0] dark:border-white/[0.08] flex items-center justify-between bg-[#F6F7FB] dark:bg-[#10131B]">
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#1C222E] border border-[#E6E8F0] dark:border-white/[0.08] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('code')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'code'
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#4B5563] dark:text-zinc-400 hover:text-[#111827] dark:hover:text-zinc-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            React Native App.js
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              activeTab === 'summary'
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#4B5563] dark:text-zinc-400 hover:text-[#111827] dark:hover:text-zinc-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Live Composition
          </button>
        </div>

        <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-zinc-400 hidden xl:inline">
          {rnAppCode.split('\n').length} lines · JS
        </span>
      </div>

      {/* Body Content */}
      {activeTab === 'code' ? (
        <div className="flex-1 min-h-0 overflow-auto studio-scrollbar bg-[#0B0D12] p-4">
          <pre className="text-[12px] leading-relaxed font-mono text-zinc-300 whitespace-pre">
            {rnAppCode}
          </pre>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-auto studio-scrollbar p-5 space-y-6">
          <div>
            <h2 className="text-xs font-semibold text-[#4B5563] dark:text-zinc-400 mb-3">
              Active Timeline & Canvas State
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1C222E] border border-[#E6E8F0] dark:border-white/[0.08]">
                <div className="text-xs text-[#4B5563] dark:text-zinc-400">Aspect Ratio</div>
                <div className="text-base font-bold mt-1">{editorState.aspectId}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1C222E] border border-[#E6E8F0] dark:border-white/[0.08]">
                <div className="text-xs text-[#4B5563] dark:text-zinc-400">Total Length</div>
                <div className="text-base font-bold font-mono tabular-nums mt-1">
                  {formatTime(totalDuration)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1C222E] border border-[#E6E8F0] dark:border-white/[0.08]">
                <div className="text-xs text-[#4B5563] dark:text-zinc-400">Filter / Effect</div>
                <div className="text-base font-bold mt-1 capitalize">
                  {skipEditMode ? 'Bypassed' : `${editorState.filterId} / ${editorState.effectId}`}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1C222E] border border-[#E6E8F0] dark:border-white/[0.08]">
                <div className="text-xs text-[#4B5563] dark:text-zinc-400">Overlays</div>
                <div className="text-base font-bold font-mono tabular-nums mt-1">
                  {editorState.stickers.length +
                    editorState.texts.length +
                    (editorState.pips ? editorState.pips.length : editorState.pip ? 1 : 0)}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[#4B5563] dark:text-zinc-400 mb-3">
              Timeline Clips
            </h2>
            <div className="divide-y divide-[#E6E8F0] dark:divide-white/[0.08] border border-[#E6E8F0] dark:border-white/[0.08] rounded-xl overflow-hidden bg-[#F6F7FB] dark:bg-[#1C222E]">
              {editorState.clips.map((clip, index) => (
                <div key={clip.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={clip.src}
                      alt={clip.title}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-md object-cover bg-zinc-900 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {index + 1}. {clip.title}
                      </div>
                      <div className="text-xs text-[#4B5563] dark:text-zinc-400">
                        {clip.type === 'video' ? 'Video' : 'Photo'} · In {formatTime(clip.trimStart)} · Out{' '}
                        {formatTime(clip.trimEnd)}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums shrink-0">
                    {formatTime(clip.trimEnd - clip.trimStart)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
