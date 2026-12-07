import React from 'react';
import { Recipe, Ingredient, Equipment } from '../../types';
import { RecipeDetailContent } from './RecipeDetailContent';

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

/**
 * Thin modal overlay: owns `isOpen`/`onClose` and overlay chrome only.
 * `RecipeDetailContent` renders the recipe details so the same surface can
 * also be hosted inside a workspace pane.
 */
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
        <RecipeDetailContent
          recipe={recipe}
          inventory={inventory}
          equipmentList={equipmentList}
          onClose={onClose}
          onStartCooking={(rec) => {
            onClose();
            onStartCooking(rec);
          }}
          onDirectCookDeduct={(rec) => {
            onClose();
            onDirectCookDeduct(rec);
          }}
          onDelete={onDelete}
          onEdit={onEdit}
          onShare={onShare}
          hideActions={hideActions}
        />
      </div>
    </div>
  );
};
