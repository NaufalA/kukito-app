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
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/20 inline-flex items-center gap-1">
              <Share2 className="w-3 h-3" /> Recipe Shared
            </span>
            <h2 className="text-base font-bold text-white mt-1.5">
              {recipe.title.trim() || 'Untitled Recipe'}
            </h2>
            {sharedAt && (
              <p className="text-[11px] text-slate-500 mt-0.5">
                Shared on {sharedAt.split('T')[0]}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white" title="Dismiss">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {recipe.description && (
            <p className="text-xs text-slate-400 mb-3">{recipe.description}</p>
          )}

          {/* Counts */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {counts.map((item) => (
              <div
                key={item.label}
                className="bg-slate-950/60 p-2 rounded-xl border border-slate-800/60 text-center"
              >
                <p className="text-xs font-bold text-white">{item.count}</p>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">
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
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg border bg-slate-800 text-slate-300 border-slate-700 flex items-center gap-1.5"
                >
                  <Wrench className="w-3 h-3 text-slate-400" />
                  {tool}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400">
            <ListChecks className="w-3.5 h-3.5 shrink-0 mt-0.5 text-orange-400" />
            <span>
              Adding saves this recipe to your collection. Your existing data is never
              overwritten — if the recipe is already here, it's added as a copy.
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-3.5 border-t border-slate-800 grid grid-cols-2 gap-2 mt-auto">
          <button
            onClick={onClose}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all border border-slate-700 active:scale-95"
          >
            Not Now
          </button>
          <button
            onClick={() => onAdd(recipe)}
            className="py-2.5 px-3 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-600/20 flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Share2 className="w-3.5 h-3.5" /> Add to Collection
          </button>
        </div>
      </div>
    </div>
  );
};
