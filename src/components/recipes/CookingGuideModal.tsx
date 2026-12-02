import React from 'react';
import { Recipe, CookingGuideLayout } from '../../types';
import { CookingGuideContent } from './CookingGuideContent';

interface CookingGuideModalProps {
  isOpen: boolean;
  recipe: Recipe;
  layout: CookingGuideLayout;
  onChangeLayout: (layout: CookingGuideLayout) => void;
  onClose: () => void;
  onFinishCooking: () => void;
}

/**
 * Thin modal overlay: owns `isOpen`/`onClose` only. `CookingGuideContent` owns
 * all guide state (completedSteps, currentStep, timer) and selects the layout
 * renderer.
 */
export const CookingGuideModal: React.FC<CookingGuideModalProps> = ({
  isOpen,
  recipe,
  layout,
  onChangeLayout,
  onClose,
  onFinishCooking,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-surface-sunken/95 flex flex-col p-4 max-w-md mx-auto">
      <CookingGuideContent
        recipe={recipe}
        layout={layout}
        onChangeLayout={onChangeLayout}
        onClose={onClose}
        onFinishCooking={() => {
          onClose();
          onFinishCooking();
        }}
      />
    </div>
  );
};
