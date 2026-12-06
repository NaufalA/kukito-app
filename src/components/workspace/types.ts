import { TabType } from '../common/BottomNav';
import { Recipe } from '../../types';

export type Surface =
  | { kind: 'tab'; tab: TabType }
  | { kind: 'recipe-detail'; recipeId: string; hideActions?: boolean }
  | { kind: 'recipe-editor'; recipeId: string | null }
  | { kind: 'cooking-guide'; recipeId: string };

export type DockableSurface = Exclude<Surface, { kind: 'tab' }>;

export interface PaneState {
  id: string;            // 'pane-<n>', stable for the session
  stack: Surface[];      // top = visible; tabs are always stack[0]
  pinned: boolean;
  widthPct: number;      // share of available width, panes sum to 100
}

export interface WorkspaceState {
  panes: PaneState[];    // 1..3, left to right
  activePaneId: string;
}

export const MAX_PANES = 3;

export function getTopSurface(pane: PaneState): Surface {
  return pane.stack[pane.stack.length - 1] ?? { kind: 'tab', tab: 'pantry' };
}

export function getRootTab(pane: PaneState): TabType | null {
  const root = pane.stack[0];
  return root && root.kind === 'tab' ? root.tab : null;
}

const TAB_TITLES: Record<TabType, string> = {
  pantry: 'Pantry',
  equipment: 'Kitchen Gear',
  ai: 'Kukito AI',
  recipes: 'Recipes',
  settings: 'Settings',
};

export function getSurfaceTitle(
  surface: Surface,
  resolveRecipe?: (recipeId: string) => Recipe | undefined
): string {
  switch (surface.kind) {
    case 'tab':
      return TAB_TITLES[surface.tab];
    case 'recipe-detail':
      return resolveRecipe?.(surface.recipeId)?.title ?? 'Recipe Detail';
    case 'recipe-editor':
      return surface.recipeId ? 'Edit Recipe' : 'New Recipe';
    case 'cooking-guide': {
      const recipe = resolveRecipe?.(surface.recipeId);
      return recipe ? `Cooking: ${recipe.title}` : 'Cooking Guide';
    }
  }
}
