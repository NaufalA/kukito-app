import React from 'react';
import { Recipe, Ingredient, Equipment } from '../../types';
import { RecipeEditorContent } from './RecipeEditorContent';

interface RecipeModalProps {
  isOpen: boolean;
  recipeToEdit?: Recipe | null;
  inventory: Ingredient[];
  equipmentList: Equipment[];
  onClose: () => void;
  onSave: (recipe: Recipe) => void;
  onUpdate: (recipe: Recipe) => void;
}

/**
 * Thin modal overlay: owns `isOpen` and overlay chrome only.
 * `RecipeEditorContent` owns the form state and actions so the same surface
 * can also be hosted inside a workspace pane.
 */
export const RecipeModal: React.FC<RecipeModalProps> = ({
  isOpen,
  recipeToEdit,
  inventory,
  equipmentList,
  onClose,
  onSave,
  onUpdate,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-surface-sunken/90 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-surface border border-border rounded-2xl p-5 shadow-2xl flex flex-col max-h-[90vh]">
        <RecipeEditorContent
          recipeToEdit={recipeToEdit}
          inventory={inventory}
          equipmentList={equipmentList}
          onClose={onClose}
          onSave={onSave}
          onUpdate={onUpdate}
        />
      </div>
    </div>
  );
};
