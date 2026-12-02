import { TabType } from '../common/BottomNav';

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

export function getRootTab(pane: PaneState): TabType {
  const root = pane.stack[0];
  return root && root.kind === 'tab' ? root.tab : 'pantry';
}
