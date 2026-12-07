import React from 'react';
import {
  ChatMessage,
  CookingGuideLayout,
  Equipment,
  Ingredient,
  Recipe,
  UserSettings,
} from '../../types';
import { ImportedData } from '../../services/export';
import { PantryView, PantryViewProps } from '../pantry/PantryView';
import { EquipmentView, EquipmentViewProps } from '../equipment/EquipmentView';
import { RecipesView, RecipesViewProps } from '../recipes/RecipesView';
import { ChatInterface } from '../ai/ChatInterface';
import { SettingsView } from '../settings/SettingsView';
import { RecipeDetailContent } from '../recipes/RecipeDetailContent';
import { RecipeEditorContent } from '../recipes/RecipeEditorContent';
import { CookingGuideContent } from '../recipes/CookingGuideContent';
import { Surface } from './types';

export interface SurfaceHostProps {
  surface: Surface;
  onPopSurface?: () => void;
  onCloseSurface?: () => void;
  onFinishCookingGuide?: () => void;
  pantry: PantryViewProps;
  equipment: EquipmentViewProps;
  ai: {
    chatMessages: ChatMessage[];
    ingredients: Ingredient[];
    equipment: Equipment[];
    apiKey: string;
    model: string;
    savedRecipes: Recipe[];
    onSendMessage: (msg: ChatMessage) => void;
    onSaveRecipe: (recipe: Recipe) => void;
    onCookRecipe: (recipe: Recipe) => void;
    onOpenSettings: () => void;
    onClearChat: () => void;
  };
  recipes: RecipesViewProps;
  settings: {
    settings: UserSettings;
    exportCounts: {
      ingredients: number;
      equipment: number;
      recipes: number;
      deductionHistory: number;
    };
    onSaveSettings: (settings: UserSettings) => void;
    onRunOnboarding: () => void;
    onImportData: (data: ImportedData) => void;
    onRecipeShareFile?: (json: string) => void;
    onResetAllData: () => void;
  };
  recipeSurfaces: {
    recipes: Recipe[];
    resolveRecipe?: (recipeId: string) => Recipe | undefined;
    inventory: Ingredient[];
    equipmentList: Equipment[];
    cookingGuideLayout: CookingGuideLayout;
    onChangeCookingGuideLayout: (layout: CookingGuideLayout) => void;
    onStartCooking: (recipe: Recipe) => void;
    onDirectCookDeduct: (recipe: Recipe) => void;
    onDeleteRecipe: (recipeId: string) => void;
    onEditRecipe: (recipe: Recipe) => void;
    onShareRecipe: (recipe: Recipe) => void;
    onSaveRecipe: (recipe: Recipe) => void;
    onUpdateRecipe: (recipe: Recipe) => void;
    onFinishCooking: (recipe: Recipe) => void;
    onTimerComplete?: (recipeTitle: string) => void;
  };
}

/**
 * Renders any navigation-level surface inside a workspace pane.
 * All application data state remains owned by `App.tsx`.
 */
export const SurfaceHost: React.FC<SurfaceHostProps> = ({
  surface,
  onPopSurface,
  onCloseSurface,
  onFinishCookingGuide,
  pantry,
  equipment,
  ai,
  recipes,
  settings,
  recipeSurfaces,
}) => {
  switch (surface.kind) {
    case 'tab':
      switch (surface.tab) {
        case 'pantry':
          return <PantryView {...pantry} />;
        case 'equipment':
          return <EquipmentView {...equipment} />;
        case 'ai':
          return (
            <div className="h-full pt-4">
              <ChatInterface {...ai} />
            </div>
          );
        case 'recipes':
          return <RecipesView {...recipes} />;
        case 'settings':
          return (
            <div className="pt-4">
              <SettingsView {...settings} />
            </div>
          );
      }

    case 'recipe-detail': {
      const recipe =
        recipeSurfaces.resolveRecipe?.(surface.recipeId) ??
        recipeSurfaces.recipes.find((r) => r.id === surface.recipeId);
      if (!recipe) {
        return <RecipesView {...recipes} />;
      }
      return (
        <div className="h-full py-4">
          <RecipeDetailContent
            recipe={recipe}
            inventory={recipeSurfaces.inventory}
            equipmentList={recipeSurfaces.equipmentList}
            onStartCooking={recipeSurfaces.onStartCooking}
            onDirectCookDeduct={recipeSurfaces.onDirectCookDeduct}
            onDelete={recipeSurfaces.onDeleteRecipe}
            onEdit={recipeSurfaces.onEditRecipe}
            onShare={recipeSurfaces.onShareRecipe}
            hideActions={surface.hideActions}
          />
        </div>
      );
    }

    case 'recipe-editor': {
      const recipeToEdit = surface.recipeId
        ? recipeSurfaces.resolveRecipe?.(surface.recipeId) ??
          recipeSurfaces.recipes.find((r) => r.id === surface.recipeId) ??
          null
        : null;
      return (
        <div className="h-full py-4">
          <RecipeEditorContent
            recipeToEdit={recipeToEdit}
            inventory={recipeSurfaces.inventory}
            equipmentList={recipeSurfaces.equipmentList}
            onClose={() => onPopSurface?.()}
            onSave={recipeSurfaces.onSaveRecipe}
            onUpdate={recipeSurfaces.onUpdateRecipe}
            showCloseButton={false}
          />
        </div>
      );
    }

    case 'cooking-guide': {
      const recipe =
        recipeSurfaces.resolveRecipe?.(surface.recipeId) ??
        recipeSurfaces.recipes.find((r) => r.id === surface.recipeId);
      if (!recipe) {
        return <RecipesView {...recipes} />;
      }
      return (
        <div className="h-full py-4">
          <CookingGuideContent
            recipe={recipe}
            layout={recipeSurfaces.cookingGuideLayout}
            onChangeLayout={recipeSurfaces.onChangeCookingGuideLayout}
            onFinishCooking={() => {
              (onFinishCookingGuide ?? onCloseSurface ?? onPopSurface)?.();
              recipeSurfaces.onFinishCooking(recipe);
            }}
            onTimerComplete={recipeSurfaces.onTimerComplete}
          />
        </div>
      );
    }
  }
};
