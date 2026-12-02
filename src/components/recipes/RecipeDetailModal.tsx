import React from 'react';
import { X, Clock, Users, Flame, Utensils, CheckCircle2, AlertCircle, Play, Trash2, Edit3, Share2 } from 'lucide-react';
import { Recipe, Ingredient, Equipment } from '../../types';

interface RecipeDetailModalProps {
  isOpen: boolean;
  recipe: Recipe | null;
  inventory: Ingredient[];
  equipmentList: Equipment[];
  onClose: () => void;
  onStartCooking: (recipe: Recipe) => void;
  onDirectCookDeduct: (recipe: Recipe) => void;
  onDelete: (recipeId: string) => void;
  onEdit: (recipe: Recipe) => void;
  onShare: (recipe: Recipe) => void;
  hideActions?: boolean;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  isOpen,
  recipe,
  inventory,
  equipmentList,
  onClose,
  onStartCooking,
  onDirectCookDeduct,
  onDelete,
  onEdit,
  onShare,
  hideActions = false,
}) => {
  if (!isOpen || !recipe) return null;

  return (
    <div className="fixed inset-0 z-50 bg-surface-sunken/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-2xl p-5 shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-3 mb-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
            {recipe.cuisine || 'Home Cooking'}
          </span>
          <div className="flex gap-1">
            {/* Share stays available even when hideActions hides edit/delete (AI-chat preview) */}
            <button onClick={() => onShare(recipe)} className="p-1 text-muted-foreground hover:text-primary-text transition-colors" title="Share recipe">
              <Share2 className="w-3.5 h-3.5" />
            </button>
            {!hideActions && (
              <>
                <button onClick={() => onEdit(recipe)} className="p-1 text-muted-foreground hover:text-info transition-colors" title="Edit">
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => onDelete(recipe.id)} className="p-1 text-muted-foreground hover:text-danger transition-colors" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">{recipe.title}</h2>
            <p className="text-xs text-muted-foreground mt-1">{recipe.description}</p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-2 py-2 border-y border-border text-center">
            <div className="bg-surface-sunken/60 p-2 rounded-xl border border-border/60">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Total Time</span>
              <p className="text-xs font-bold text-foreground mt-0.5">
                {recipe.prepTimeMinutes + recipe.cookTimeMinutes} mins
              </p>
            </div>
            <div className="bg-surface-sunken/60 p-2 rounded-xl border border-border/60">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Servings</span>
              <p className="text-xs font-bold text-foreground mt-0.5">{recipe.servings} people</p>
            </div>
            <div className="bg-surface-sunken/60 p-2 rounded-xl border border-border/60">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Difficulty</span>
              <p className="text-xs font-bold text-primary-text mt-0.5">{recipe.difficulty}</p>
            </div>
          </div>

          {/* Required Ingredients Checker */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Ingredients Needed
            </h3>
            <div className="space-y-1.5">
              {recipe.ingredients.map((ing, idx) => {
                const matched = inventory.find((inv) =>
                  inv.name.toLowerCase() === ing.name.toLowerCase()
                );
                const hasEnough = matched && matched.quantity >= ing.amount;

                return (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-surface-sunken border border-border/80 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {hasEnough ? (
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-warning shrink-0" />
                      )}
                      <span className="font-semibold text-foreground">{ing.name}</span>
                    </div>

                    <div className="text-right">
                      <span className="text-foreground font-bold">{ing.amount} {ing.unit}</span>
                      {matched && (
                        <span className="text-[10px] text-subtle-foreground block">
                          Have: {matched.quantity} {matched.unit}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Equipment Needed */}
          {recipe.equipment && recipe.equipment.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Equipment Needed
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {recipe.equipment.map((tool, idx) => {
                  const matched = equipmentList.find((e) =>
                    e.name.toLowerCase().includes(tool.toLowerCase())
                  );
                  const isReady = matched ? matched.isAvailable : false;

                  return (
                    <span
                      key={idx}
                      className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${isReady
                          ? 'bg-surface-raised text-foreground border-border-strong'
                          : 'bg-warning/10 text-warning border-warning/40'
                        }`}
                    >
                      <Utensils className="w-3 h-3 text-muted-foreground" />
                      {tool}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-3.5 border-t border-border grid grid-cols-2 gap-2 mt-auto">
          <button
            onClick={() => {
              onClose();
              onDirectCookDeduct(recipe);
            }}
            className="py-2.5 px-3 bg-surface-raised hover:bg-border-strong text-foreground rounded-xl text-xs font-bold transition-all border border-border-strong active:scale-95"
          >
            Quick Deduct
          </button>
          <button
            onClick={() => {
              onClose();
              onStartCooking(recipe);
            }}
            className="py-2.5 px-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 active:scale-95"
          >
            <Play className="w-3.5 h-3.5" /> Start Cooking Mode
          </button>
        </div>
      </div>
    </div>
  );
};
