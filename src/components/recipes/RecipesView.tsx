import React from 'react';
import { Plus } from 'lucide-react';
import { Ingredient, Recipe } from '../../types';
import { RecipeCard } from './RecipeCard';

export interface RecipesViewProps {
  recipes: Recipe[];
  inventory: Ingredient[];
  onCreateRecipe: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onShareRecipe: (recipe: Recipe) => void;
}

export const RecipesView: React.FC<RecipesViewProps> = ({
  recipes,
  inventory,
  onCreateRecipe,
  onOpenRecipe,
  onDeleteRecipe,
  onEditRecipe,
  onShareRecipe,
}) => {
  return (
    <div className="space-y-3.5 pb-6">
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-4 pb-3 bg-background/95 backdrop-blur-sm border-b border-border/60 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-foreground">Recipe Collection</h2>
          <p className="text-[11px] text-muted-foreground">
            {recipes.length} recipes matched against your pantry
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onCreateRecipe}
            className="flex items-center gap-1 px-3 py-1.5 bg-success hover:bg-success/90 text-success-foreground rounded-xl text-xs font-bold transition-all shadow-md shadow-success/20 active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" /> Create
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 @[28rem]:grid-cols-2 @[48rem]:grid-cols-3 gap-2.5">
        {recipes.map((recipe, index) => (
          <RecipeCard
            key={`${recipe.id}-${index}`}
            recipe={recipe}
            inventory={inventory}
            onOpen={onOpenRecipe}
            onDelete={onDeleteRecipe}
            onEdit={onEditRecipe}
            onShare={onShareRecipe}
          />
        ))}
      </div>
    </div>
  );
};
