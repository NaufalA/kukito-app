import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemePreference } from '../../types';

interface AppearanceSettingsProps {
  theme: ThemePreference;
  onChange: (theme: ThemePreference) => void;
}

const OPTIONS: { value: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

/** System / Light / Dark selector. Persisted via the parent's onSaveSettings. */
export const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
  theme,
  onChange,
}) => {
  return (
    <div className="bg-surface border border-border rounded-2xl p-4 space-y-3">
      <h3 className="text-xs font-bold text-primary-foreground uppercase tracking-wider">
        Appearance
      </h3>
      <p className="text-xs text-muted-foreground">
        Follow your device theme, or choose a palette that stays fixed.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const isActive = option.value === theme;
          return (
            <button
              key={option.value}
              onClick={() => onChange(option.value)}
              aria-pressed={isActive}
              className={`flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-semibold transition-all active:scale-95 ${
                isActive
                  ? 'bg-primary/10 border-primary text-primary-text'
                  : 'bg-surface-raised border-border-strong text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-4 h-4" />
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
