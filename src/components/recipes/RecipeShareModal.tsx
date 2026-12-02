import React from 'react';
import { X, Share2, ListChecks, Wrench } from 'lucide-react';
import { Recipe } from '../../types';

interface RecipeShareModalProps {
  recipe: Recipe | null;
  sharedAt: string | null;
  onAdd: (recipe: Recipe) => void;
  onClose: () => void;
}

/**
 * Receive-side preview for a shared recipe file. Nothing is persisted until
 * the user taps "Add to Collection".
 */
export const RecipeShareModal: React.FC<RecipeShareModalProps> = ({
  recipe,
  sharedAt,
  onAdd,
  onClose,
}) => {
  if (!recipe) return null;

  const counts = [
    { label: 'Ingredients', count: recipe.ingredients.length },
    { label: 'Steps', count: recipe.steps.length },
    { label: 'Tools', count: recipe.equipment.length },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-surface-sunken/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-5 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20 inline-flex items-center gap-1">
              <Share2 className="w-3 h-3" /> Recipe Shared
            </span>
            <h2 className="text-base font-bold text-primary-foreground mt-1.5">
              {recipe.title.trim() || 'Untitled Recipe'}
            </h2>
            {sharedAt && (
              <p className="text-[11px] text-subtle-foreground mt-0.5">
                Shared on {sharedAt.split('T')[0]}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground" title="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {recipe.description && (
            <p className="text-xs text-muted-foreground mb-3">{recipe.description}</p>
          )}

          {/* Counts */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {counts.map((item) => (
              <div
                key={item.label}
                className="bg-surface-sunken/60 p-2 rounded-xl border border-border/60 text-center"
              >
                <p className="text-xs font-bold text-primary-foreground">{item.count}</p>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {/* Tools preview */}
          {recipe.equipment.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {recipe.equipment.map((tool, idx) => (
                <span
                  key={idx}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg border bg-surface-raised text-muted-foreground border-border-strong flex items-center gap-1.5"
                >
                  <Wrench className="w-3 h-3 text-muted-foreground" />
                  {tool}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-surface-sunken/60 border border-border/80 text-[11px] text-muted-foreground">
            <ListChecks className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary-text" />
            <span>
              Adding saves this recipe to your collection. Your existing data is never
              overwritten — if the recipe is already here, it's added as a copy.
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-3.5 border-t border-border grid grid-cols-2 gap-2 mt-auto">
          <button
            onClick={onClose}
            className="py-2.5 px-3 bg-surface-raised hover:bg-border-strong text-foreground rounded-xl text-xs font-bold transition-all border border-border-strong active:scale-95"
          >
            Not Now
          </button>
          <button
            onClick={() => onAdd(recipe)}
            className="py-2.5 px-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Share2 className="w-3 h-3" /> Add to Collection
          </button>
        </div>
      </div>
    </div>
  );
};
