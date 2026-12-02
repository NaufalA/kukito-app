import { useReducer, useCallback, useMemo } from 'react';
import { TabType } from '../common/BottomNav';
import {
  DockableSurface,
  MAX_PANES,
  PaneState,
  Surface,
  WorkspaceState,
  getRootTab,
  getTopSurface,
} from './types';

interface InternalWorkspaceState extends WorkspaceState {
  nextPaneNum: number;
  /** Most-recently-focused pane IDs from oldest (index 0) to newest (last). */
  focusOrder: string[];
  /** Incremented whenever navigation had to replace a pinned pane at MAX_PANES. */
  allPinnedNoticeCount: number;
}

type WorkspaceAction =
  | { type: 'NAVIGATE_TAB'; tab: TabType }
  | { type: 'FOCUS_PANE'; paneId: string }
  | { type: 'TOGGLE_PIN'; paneId: string }
  | { type: 'CLOSE_PANE'; paneId: string }
  | { type: 'PUSH_SURFACE'; surface: DockableSurface; paneId?: string }
  | { type: 'POP_SURFACE'; paneId?: string }
  | { type: 'RESIZE_PANES'; widths: number[] }
  | { type: 'RESET_PANE_TO_TAB'; paneId: string; tab: TabType }
  | { type: 'CLEAR_RECIPE'; recipeId: string };

function createInitialState(): InternalWorkspaceState {
  return {
    panes: [
      {
        id: 'pane-1',
        stack: [{ kind: 'tab', tab: 'pantry' }],
        pinned: false,
        widthPct: 100,
      },
    ],
    activePaneId: 'pane-1',
    nextPaneNum: 2,
    focusOrder: ['pane-1'],
    allPinnedNoticeCount: 0,
  };
}

function touchFocusOrder(order: string[], paneId: string): string[] {
  return [...order.filter((id) => id !== paneId), paneId];
}

function distributeWidthsEvenly(panes: PaneState[]): PaneState[] {
  if (panes.length === 0) return panes;
  const share = 100 / panes.length;
  return panes.map((pane) => ({ ...pane, widthPct: share }));
}

function normalizeWidths(panes: PaneState[]): PaneState[] {
  const total = panes.reduce((sum, p) => sum + p.widthPct, 0);
  if (total <= 0) return distributeWidthsEvenly(panes);
  return panes.map((pane) => ({ ...pane, widthPct: (pane.widthPct / total) * 100 }));
}

function surfaceReferencesRecipe(surface: Surface, recipeId: string): boolean {
  if (surface.kind === 'tab') return false;
  return surface.recipeId === recipeId;
}

function workspaceReducer(
  state: InternalWorkspaceState,
  action: WorkspaceAction
): InternalWorkspaceState {
  switch (action.type) {
    case 'NAVIGATE_TAB': {
      // Focus existing pane if this tab is already its root.
      // If it was already active, reset to the root tab; if unfocused, keep its stack intact.
      const existing = state.panes.find((p) => getRootTab(p) === action.tab);
      if (existing) {
        const isAlreadyActive = existing.id === state.activePaneId;
        return {
          ...state,
          panes: isAlreadyActive
            ? state.panes.map((p) =>
                p.id === existing.id ? { ...p, stack: [{ kind: 'tab', tab: action.tab }] } : p
              )
            : state.panes,
          activePaneId: existing.id,
          focusOrder: touchFocusOrder(state.focusOrder, existing.id),
        };
      }

      // Target the active pane if it is unpinned.
      const activePane = state.panes.find((p) => p.id === state.activePaneId);
      if (activePane && !activePane.pinned) {
        return {
          ...state,
          panes: state.panes.map((p) =>
            p.id === activePane.id ? { ...p, stack: [{ kind: 'tab', tab: action.tab }] } : p
          ),
          focusOrder: touchFocusOrder(state.focusOrder, activePane.id),
        };
      }

      // Otherwise target the first unpinned pane.
      const firstUnpinned = state.panes.find((p) => !p.pinned);
      if (firstUnpinned) {
        return {
          ...state,
          panes: state.panes.map((p) =>
            p.id === firstUnpinned.id ? { ...p, stack: [{ kind: 'tab', tab: action.tab }] } : p
          ),
          activePaneId: firstUnpinned.id,
          focusOrder: touchFocusOrder(state.focusOrder, firstUnpinned.id),
        };
      }

      // Every pane is pinned: open a new pane if under MAX_PANES.
      if (state.panes.length < MAX_PANES) {
        const newId = `pane-${state.nextPaneNum}`;
        const nextPanes = distributeWidthsEvenly([
          ...state.panes,
          {
            id: newId,
            stack: [{ kind: 'tab', tab: action.tab }],
            pinned: false,
            widthPct: 0,
          },
        ]);
        return {
          ...state,
          panes: nextPanes,
          activePaneId: newId,
          nextPaneNum: state.nextPaneNum + 1,
          focusOrder: touchFocusOrder(state.focusOrder, newId),
        };
      }

      // All 3 panes are pinned: replace the least-recently-focused pane.
      const lrfId =
        state.focusOrder.find((id) => state.panes.some((p) => p.id === id)) ??
        state.panes[0].id;
      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === lrfId ? { ...p, stack: [{ kind: 'tab', tab: action.tab }] } : p
        ),
        activePaneId: lrfId,
        focusOrder: touchFocusOrder(state.focusOrder, lrfId),
        allPinnedNoticeCount: state.allPinnedNoticeCount + 1,
      };
    }

    case 'FOCUS_PANE': {
      if (!state.panes.some((p) => p.id === action.paneId)) return state;
      if (state.activePaneId === action.paneId) return state;
      return {
        ...state,
        activePaneId: action.paneId,
        focusOrder: touchFocusOrder(state.focusOrder, action.paneId),
      };
    }

    case 'TOGGLE_PIN': {
      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === action.paneId ? { ...p, pinned: !p.pinned } : p
        ),
      };
    }

    case 'CLOSE_PANE': {
      const target = state.panes.find((p) => p.id === action.paneId);
      if (!target) return state;

      // If the pane has a pushed surface, pop it rather than closing the pane.
      if (target.stack.length > 1) {
        return {
          ...state,
          panes: state.panes.map((p) =>
            p.id === target.id ? { ...p, stack: p.stack.slice(0, -1) } : p
          ),
        };
      }

      // Closing the last pane always falls back to Pantry.
      if (state.panes.length <= 1) {
        return {
          ...state,
          panes: [
            {
              ...target,
              stack: [{ kind: 'tab', tab: 'pantry' }],
              pinned: false,
              widthPct: 100,
            },
          ],
          activePaneId: target.id,
          focusOrder: [target.id],
        };
      }

      const remaining = normalizeWidths(state.panes.filter((p) => p.id !== target.id));
      const nextFocusOrder = state.focusOrder.filter((id) => id !== target.id);
      const nextActiveId =
        state.activePaneId === target.id
          ? nextFocusOrder[nextFocusOrder.length - 1] ?? remaining[0].id
          : state.activePaneId;

      return {
        ...state,
        panes: remaining,
        activePaneId: nextActiveId,
        focusOrder: nextFocusOrder.length > 0 ? nextFocusOrder : [nextActiveId],
      };
    }

    case 'PUSH_SURFACE': {
      const targetId = action.paneId ?? state.activePaneId;
      return {
        ...state,
        panes: state.panes.map((p) => {
          if (p.id !== targetId) return p;
          const top = getTopSurface(p);
          if (top.kind === action.surface.kind && top.recipeId === action.surface.recipeId) {
            return p;
          }
          return { ...p, stack: [...p.stack, action.surface] };
        }),
        activePaneId: targetId,
        focusOrder: touchFocusOrder(state.focusOrder, targetId),
      };
    }

    case 'POP_SURFACE': {
      const targetId = action.paneId ?? state.activePaneId;
      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === targetId && p.stack.length > 1
            ? { ...p, stack: p.stack.slice(0, -1) }
            : p
        ),
      };
    }

    case 'RESIZE_PANES': {
      if (action.widths.length !== state.panes.length) return state;
      const updated = state.panes.map((pane, idx) => ({
        ...pane,
        widthPct: action.widths[idx],
      }));
      return {
        ...state,
        panes: normalizeWidths(updated),
      };
    }

    case 'RESET_PANE_TO_TAB': {
      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === action.paneId ? { ...p, stack: [{ kind: 'tab', tab: action.tab }] } : p
        ),
      };
    }

    case 'CLEAR_RECIPE': {
      let changed = false;
      const nextPanes = state.panes.map((p) => {
        if (!p.stack.some((s) => surfaceReferencesRecipe(s, action.recipeId))) {
          return p;
        }
        changed = true;
        return {
          ...p,
          stack: [{ kind: 'tab' as const, tab: 'recipes' as TabType }],
        };
      });
      if (!changed) return state;
      return {
        ...state,
        panes: nextPanes,
      };
    }

    default:
      return state;
  }
}

export function useWorkspace() {
  const [internal, dispatch] = useReducer(workspaceReducer, undefined, createInitialState);

  const state: WorkspaceState = useMemo(
    () => ({
      panes: internal.panes,
      activePaneId: internal.activePaneId,
    }),
    [internal.panes, internal.activePaneId]
  );

  const activePane =
    state.panes.find((p) => p.id === state.activePaneId) ?? state.panes[0];
  const activeSurface: Surface = getTopSurface(activePane);
  const activeTab: TabType = getRootTab(activePane);

  const navigateTab = useCallback((tab: TabType) => {
    dispatch({ type: 'NAVIGATE_TAB', tab });
  }, []);

  const focusPane = useCallback((paneId: string) => {
    dispatch({ type: 'FOCUS_PANE', paneId });
  }, []);

  const togglePin = useCallback((paneId: string) => {
    dispatch({ type: 'TOGGLE_PIN', paneId });
  }, []);

  const closePane = useCallback((paneId: string) => {
    dispatch({ type: 'CLOSE_PANE', paneId });
  }, []);

  const pushSurface = useCallback((surface: DockableSurface, paneId?: string) => {
    dispatch({ type: 'PUSH_SURFACE', surface, paneId });
  }, []);

  const popSurface = useCallback((paneId?: string) => {
    dispatch({ type: 'POP_SURFACE', paneId });
  }, []);

  const resizePanes = useCallback((widths: number[]) => {
    dispatch({ type: 'RESIZE_PANES', widths });
  }, []);

  const resetPaneToTab = useCallback((paneId: string, tab: TabType) => {
    dispatch({ type: 'RESET_PANE_TO_TAB', paneId, tab });
  }, []);

  const clearRecipe = useCallback((recipeId: string) => {
    dispatch({ type: 'CLEAR_RECIPE', recipeId });
  }, []);

  return {
    state,
    activePane,
    activeSurface,
    activeTab,
    allPinnedNoticeCount: internal.allPinnedNoticeCount,
    navigateTab,
    focusPane,
    togglePin,
    closePane,
    pushSurface,
    popSurface,
    resizePanes,
    resetPaneToTab,
    clearRecipe,
  };
}
