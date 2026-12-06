import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface HeaderProps {
  ingredientCount: number;
  equipmentCount: number;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  paneCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  ingredientCount,
  equipmentCount,
  resolvedTheme,
  onToggleTheme,
  paneCount = 1,
}) => {
  const isDark = resolvedTheme === 'dark';
  const wideWidthClass =
    paneCount <= 1
      ? 'lg:w-[70%] lg:max-w-4xl'
      : 'lg:w-[min(100%,max(70vw,980px))] lg:max-w-[1600px]';

  return (
    <header className="sticky top-0 z-30 bg-surface/95 border-b border-border/80 px-4 py-3 backdrop-blur-none">
      <div className={`max-w-md ${wideWidthClass} mx-auto flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-sm shadow-primary/20 shrink-0">
            <span className="text-xl select-none" role="img" aria-label="pinched fingers">🤌</span>
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-1">
              Kukito!
            </h1>
            <p className="text-[11px] text-muted-foreground font-medium truncate">
              {ingredientCount} ingredients · {equipmentCount} tools ready
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="p-2 rounded-xl bg-surface-sunken border border-border-strong text-foreground hover:bg-border transition-all active:scale-95 shrink-0"
        >
          {isDark ? <Sun className="w-4 h-4 text-primary-text" /> : <Moon className="w-4 h-4 text-foreground" />}
        </button>
      </div>
    </header>
  );
};
