import React, { useState } from 'react';
import { Check, ChevronDown, LayoutGrid, List } from 'lucide-react';
import { CookingGuideLayout } from '../../types';

interface CookingGuideLayoutMenuProps {
  layout: CookingGuideLayout;
  onChange: (layout: CookingGuideLayout) => void;
}

const OPTIONS: { value: CookingGuideLayout; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'paged', label: 'Paged', icon: LayoutGrid },
  { value: 'list', label: 'List', icon: List },
];

/**
 * Quick switcher in the guide header: icon + popover (not a blind cycle).
 * Clicking an option updates the persisted cookingGuideLayout setting.
 */
export const CookingGuideLayoutMenu: React.FC<CookingGuideLayoutMenuProps> = ({
  layout,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-raised border border-border-strong text-[11px] font-semibold text-foreground hover:bg-border-strong transition-colors"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title="Cooking guide layout"
      >
        {layout === 'paged' ? <LayoutGrid className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
        <span className="capitalize">{layout}</span>
        <ChevronDown className="w-3 h-3 text-muted-foreground" />
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close layout menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 top-full mt-1.5 z-50 w-36 rounded-xl border border-border bg-surface p-1 shadow-xl"
          >
            {OPTIONS.map((option) => {
              const Icon = option.icon;
              const isActive = option.value === layout;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary-text'
                      : 'text-muted-foreground hover:text-foreground hover:bg-surface-raised'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5" />
                    {option.label}
                  </span>
                  {isActive && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
