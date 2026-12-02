import React from 'react';
import { Bookmark, Sparkles, Clock, Check } from 'lucide-react';
import { Recipe } from '../../types';

interface RecipeCardAiProps {
  recipe: Recipe;
  isSaved: boolean;
  onSave: (recipe: Recipe) => void;
  onCook: (recipe: Recipe) => void;
}

export const RecipeCardAi: React.FC<RecipeCardAiProps> = ({ recipe, isSaved, onSave, onCook }) => {
  return (
    <div className="mt-3 p-4 rounded-2xl bg-surface-sunken border border-primary/30 shadow-lg text-left">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-primary-text bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
          AI Tailored Recipe 🤌
        </span>
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Clock className="w-3 h-3 text-subtle-foreground" />
          <span>{recipe.prepTimeMinutes + recipe.cookTimeMinutes}m</span>
        </div>
      </div>

      <h4 className="text-sm font-bold text-primary-foreground">{recipe.title}</h4>
      <p className="text-xs text-muted-foreground mt-1">{recipe.description}</p>

      {/* Ingredients list */}
      <div className="mt-3 pt-2.5 border-t border-border/80">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
          Ingredients Required:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {recipe.ingredients.map((ing, i) => (
            <span
              key={i}
              className="text-[11px] bg-surface-raised border border-border text-muted-foreground px-2 py-0.5 rounded-lg"
            >
              {ing.name} ({ing.amount} {ing.unit})
            </span>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-3.5 pt-2.5 border-t border-border grid grid-cols-2 gap-2">
        <button
          onClick={() => onSave(recipe)}
          disabled={isSaved}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
            isSaved
              ? 'bg-success/10 border border-success/30 text-success'
              : 'bg-surface-raised border border-border-strong text-foreground hover:bg-border-strong'
          }`}
        >
          {isSaved ? (
            <>
              <Check className="w-3.5 h-3.5" /> Saved!
            </>
          ) : (
            <>
              <Bookmark className="w-3.5 h-3.5" /> Save Recipe
            </>
          )}
        </button>

        <button
          onClick={() => onCook(recipe)}
          className="py-2 px-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 active:scale-95"
        >
          <Sparkles className="w-3.5 h-3.5" /> Cook & Deduct
        </button>
      </div>
    </div>
  );
};
