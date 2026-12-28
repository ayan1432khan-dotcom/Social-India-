import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  showLabel?: boolean;
}

export function ThemeToggle({ compact = false, showLabel = false }: ThemeToggleProps) {
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border transition-all duration-200 active:scale-95 shrink-0 ${
        compact ? 'h-9 px-2.5' : 'h-10 px-3'
      } bg-[#E3E7F2] dark:bg-[#222836] border-[#737786]/20 dark:border-[#C8CEE0]/15 text-[#1A1C22] dark:text-[#F3F5FA] hover:brightness-95 dark:hover:brightness-110`}
    >
      <span
        className={`inline-flex transition-transform duration-300 ${
          isDarkMode ? 'rotate-0' : 'rotate-180'
        }`}
      >
        {isDarkMode ? (
          <Moon className="w-4 h-4 text-amber-400 fill-amber-400/20" />
        ) : (
          <Sun className="w-4 h-4 text-amber-500 fill-amber-500/20" />
        )}
      </span>
      {showLabel && (
        <span className="text-xs font-bold whitespace-nowrap">
          {isDarkMode ? 'Dark' : 'Light'}
        </span>
      )}
    </button>
  );
}
