import React from 'react';
import { Clock, CheckCircle2, AlertCircle, Trash2, Edit3, MessageSquare, Share2 } from 'lucide-react';
import { Recipe, Ingredient } from '../../types';

interface RecipeCardProps {
  recipe: Recipe;
  inventory: Ingredient[];
  onOpen: (recipe: Recipe) => void;
  onDelete: (recipeId: string) => void;
  onEdit: (recipe: Recipe) => void;
  onShare: (recipe: Recipe) => void;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, inventory, onOpen, onDelete, onEdit, onShare }) => {
  // Calculate match percentage
  const matchedCount = recipe.ingredients.filter((recIng) =>
    inventory.some(
      (inv) =>
        inv.quantity > 0 &&
        (inv.name.toLowerCase() === recIng.name.toLowerCase())
    )
  ).length;

  const totalCount = recipe.ingredients.length;
  const isCompleteMatch = matchedCount === totalCount && totalCount > 0;

  return (
    <div className="p-4 rounded-2xl border border-border/80 bg-surface hover:border-border-strong transition-all cursor-pointer relative">
      {/* Main clickable area */}
      <div onClick={() => onOpen(recipe)} className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text min-w-0 truncate">
          {recipe.cuisine || 'Home Cooking'}
        </span>

        {isCompleteMatch ? (
          <span className="text-[10px] font-semibold bg-success/20 text-success px-2 py-0.5 rounded-full border border-success/30 flex items-center gap-1 shrink-0 whitespace-nowrap">
            <CheckCircle2 className="w-3 h-3 shrink-0" /> Ready (All In Stock)
          </span>
        ) : (
          <span className="text-[10px] font-medium bg-surface-raised text-muted-foreground px-2 py-0.5 rounded-full border border-border-strong/60 flex items-center gap-1 shrink-0 whitespace-nowrap">
            {matchedCount}/{totalCount} ingredients
          </span>
        )}
      </div>

      <h3 className="text-sm font-bold text-foreground">{recipe.title}</h3>
      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{recipe.description}</p>

      {/* Stats row + Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 pt-2 border-t border-border/80">
        <div className="flex items-center gap-1 shrink-0">
          <Clock className="w-3.5 h-3.5 text-subtle-foreground" />
          <span className="text-xs text-muted-foreground whitespace-nowrap">{recipe.prepTimeMinutes + recipe.cookTimeMinutes} mins</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={(e) => { e.stopPropagation(); onOpen(recipe); }}
            className="flex items-center gap-1 px-2 py-1 bg-surface-raised hover:bg-primary/80 text-muted-foreground hover:text-primary-foreground rounded-lg text-[10px] font-medium transition-colors border border-border-strong/60 active:scale-95 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-3 h-3 shrink-0" /> Guide & Cook
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(recipe); }}
            className="flex items-center gap-1 px-2 py-1 bg-surface-raised hover:bg-info/80 text-muted-foreground hover:text-info-foreground rounded-lg text-[10px] font-medium transition-colors border border-border-strong/60 active:scale-95 whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-3 h-3 shrink-0" /> Edit
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onShare(recipe); }}
            title="Share recipe"
            aria-label="Share recipe"
            className="flex items-center px-2 py-1 bg-surface-raised hover:bg-primary/80 text-muted-foreground hover:text-primary-foreground rounded-lg text-[10px] font-medium transition-colors border border-border-strong/60 active:scale-95 shrink-0"
          >
            <Share2 className="w-3 h-3" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(recipe.id); }}
            className="flex items-center gap-1 px-2 py-1 bg-surface-raised hover:bg-danger/80 text-muted-foreground hover:text-danger-foreground rounded-lg text-[10px] font-medium transition-colors border border-border-strong/60 active:scale-95 shrink-0"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
