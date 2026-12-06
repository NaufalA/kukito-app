import { useReducer, useCallback, useMemo, useEffect, useRef } from 'react';
import { TabType } from '../common/BottomNav';
import { storageService } from '../../services/storage';
import { DEFAULT_WORKSPACE_PANES, MIN_WORKSPACE_PANES, MAX_WORKSPACE_PANES } from '../../types';
import {
  DockableSurface,
  PaneState,
  Surface,
  WorkspaceState,
  getRootTab,
  getTopSurface,
} from './types';

const PERSIST_DEBOUNCE_MS = 300;

interface InternalWorkspaceState extends WorkspaceState {
  nextPaneNum: number;
  /** Most-recently-focused pane IDs from oldest (index 0) to newest (last). */
  focusOrder: string[];
  /** Incremented whenever navigation had to replace a pinned pane at maxPanes. */
  allPinnedNoticeCount: number;
  maxPanes: number;
}

type WorkspaceAction =
  | { type: 'NAVIGATE_TAB'; tab: TabType }
  | { type: 'FOCUS_PANE'; paneId: string }
  | { type: 'TOGGLE_PIN'; paneId: string }
  | { type: 'CLOSE_PANE'; paneId: string }
  | { type: 'FINISH_COOKING_GUIDE_PANE'; paneId: string }
  | { type: 'PUSH_SURFACE'; surface: DockableSurface; paneId?: string }
  | { type: 'OPEN_COOKING_GUIDE_PANE'; recipeId: string }
  | { type: 'POP_SURFACE'; paneId?: string }
  | { type: 'RESIZE_PANES'; widths: number[] }
  | { type: 'RESIZE_ADJACENT'; leftIndex: number; leftPct: number; rightPct: number }
  | { type: 'REORDER_PANES'; sourcePaneId: string; targetPaneId: string }
  | { type: 'MOVE_PANE_BY'; paneId: string; delta: -1 | 1 }
  | { type: 'SET_MAX_PANES'; maxPanes: number }
  | { type: 'RESET_PANE_TO_TAB'; paneId: string; tab: TabType }
  | { type: 'CLEAR_RECIPE'; recipeId: string }
  | { type: 'RESET_WORKSPACE' };

function clampMaxPanes(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_WORKSPACE_PANES;
  return Math.min(MAX_WORKSPACE_PANES, Math.max(MIN_WORKSPACE_PANES, Math.round(value)));
}

function createDefaultState(maxPanes: number): InternalWorkspaceState {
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
    maxPanes: clampMaxPanes(maxPanes),
  };
}

function createInitialState(maxPanes: number): InternalWorkspaceState {
  const limit = clampMaxPanes(maxPanes);
  const persisted = storageService.getWorkspaceLayout(limit);
  if (!persisted) return createDefaultState(limit);

  // Only root tabs are restored — never transient detail/editor/guide stacks.
  const panes: PaneState[] = persisted.panes.map((p, idx) => ({
    id: `pane-${idx + 1}`,
    stack: [{ kind: 'tab', tab: p.rootTab }],
    pinned: p.pinned,
    widthPct: p.widthPct,
  }));
  const activePane = panes[persisted.activeIndex] ?? panes[0];
  const focusOrder = [
    ...panes.filter((p) => p.id !== activePane.id).map((p) => p.id),
    activePane.id,
  ];

  return {
    panes,
    activePaneId: activePane.id,
    nextPaneNum: panes.length + 1,
    focusOrder,
    allPinnedNoticeCount: 0,
    maxPanes: limit,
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

function isCookingGuidePane(pane: PaneState): boolean {
  return getTopSurface(pane).kind === 'cooking-guide';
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

      // Every pane is pinned: open a new pane if under configured maxPanes.
      if (state.panes.length < state.maxPanes) {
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

      // At maxPanes and all panes pinned: replace the least-recently-focused pane.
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

    case 'FINISH_COOKING_GUIDE_PANE': {
      const target = state.panes.find((p) => p.id === action.paneId);
      if (!target) return state;

      const openGuideCount = state.panes.filter(isCookingGuidePane).length;
      const otherRecipesPane = state.panes.find(
        (p) => p.id !== target.id && getRootTab(p) === 'recipes'
      );

      // 1. More than one cooking guide open → just close this cooking guide.
      if (openGuideCount > 1) {
        if (target.stack.length > 1) {
          return {
            ...state,
            panes: state.panes.map((p) =>
              p.id === target.id ? { ...p, stack: p.stack.slice(0, -1) } : p
            ),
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

      // 2. Only one cooking guide open, and Recipes list pane is open → close guide & focus Recipes.
      if (otherRecipesPane) {
        const remaining =
          target.stack.length > 1
            ? state.panes.map((p) =>
                p.id === target.id ? { ...p, stack: p.stack.slice(0, -1) } : p
              )
            : normalizeWidths(state.panes.filter((p) => p.id !== target.id));
        const nextFocusOrder = touchFocusOrder(
          state.focusOrder.filter((id) => remaining.some((p) => p.id === id)),
          otherRecipesPane.id
        );
        return {
          ...state,
          panes: remaining,
          activePaneId: otherRecipesPane.id,
          focusOrder: nextFocusOrder,
        };
      }

      // 3. Only one cooking guide open, and Recipes list is NOT open → replace with Recipes & focus it.
      return {
        ...state,
        panes: state.panes.map((p) =>
          p.id === target.id
            ? {
                ...p,
                stack: [{ kind: 'tab' as const, tab: 'recipes' as TabType }],
                pinned: false,
              }
            : p
        ),
        activePaneId: target.id,
        focusOrder: touchFocusOrder(state.focusOrder, target.id),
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

    case 'OPEN_COOKING_GUIDE_PANE': {
      // Focus existing standalone or pushed cooking guide for the same recipe.
      const existingGuide = state.panes.find((p) => {
        const top = getTopSurface(p);
        return top.kind === 'cooking-guide' && top.recipeId === action.recipeId;
      });
      if (existingGuide) {
        return {
          ...state,
          activePaneId: existingGuide.id,
          focusOrder: touchFocusOrder(state.focusOrder, existingGuide.id),
        };
      }

      // If the active pane has a recipe-detail for this recipe pushed on top of
      // Recipes, pop it so the recipe list remains visible beside the guide pane.
      const cleanedPanes = state.panes.map((p) => {
        if (p.id !== state.activePaneId || p.stack.length <= 1) return p;
        const top = getTopSurface(p);
        if (top.kind === 'recipe-detail' && top.recipeId === action.recipeId) {
          return { ...p, stack: p.stack.slice(0, -1) };
        }
        return p;
      });

      const guideSurface: Surface = { kind: 'cooking-guide', recipeId: action.recipeId };

      // Spawn a new pinned pane if under configured maxPanes so multiple recipes can cook side-by-side.
      if (cleanedPanes.length < state.maxPanes) {
        const newId = `pane-${state.nextPaneNum}`;
        const nextPanes = distributeWidthsEvenly([
          ...cleanedPanes,
          {
            id: newId,
            stack: [guideSurface],
            pinned: true,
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

      // At maxPanes: prefer replacing an unpinned non-Recipes pane, else unpinned,
      // else least-recently-focused non-Recipes pane, else least-recently-focused.
      const unpinnedNonRecipes = cleanedPanes.find(
        (p) => !p.pinned && getRootTab(p) !== 'recipes'
      );
      const anyUnpinned = cleanedPanes.find((p) => !p.pinned);
      const lrfNonRecipesId = state.focusOrder.find((id) => {
        const pane = cleanedPanes.find((p) => p.id === id);
        return pane && getRootTab(pane) !== 'recipes';
      });
      const lrfAnyId =
        state.focusOrder.find((id) => cleanedPanes.some((p) => p.id === id)) ??
        cleanedPanes[0].id;

      const targetId =
        unpinnedNonRecipes?.id ?? anyUnpinned?.id ?? lrfNonRecipesId ?? lrfAnyId;
      const allPinned = !anyUnpinned;

      return {
        ...state,
        panes: cleanedPanes.map((p) =>
          p.id === targetId ? { ...p, stack: [guideSurface], pinned: true } : p
        ),
        activePaneId: targetId,
        focusOrder: touchFocusOrder(state.focusOrder, targetId),
        allPinnedNoticeCount: allPinned
          ? state.allPinnedNoticeCount + 1
          : state.allPinnedNoticeCount,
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

    case 'RESIZE_ADJACENT': {
      const { leftIndex, leftPct, rightPct } = action;
      if (leftIndex < 0 || leftIndex + 1 >= state.panes.length) return state;
      if (!Number.isFinite(leftPct) || !Number.isFinite(rightPct) || leftPct <= 0 || rightPct <= 0) {
        return state;
      }
      const nextPanes = state.panes.map((pane, idx) => {
        if (idx === leftIndex) return { ...pane, widthPct: leftPct };
        if (idx === leftIndex + 1) return { ...pane, widthPct: rightPct };
        return pane;
      });
      return {
        ...state,
        panes: normalizeWidths(nextPanes),
      };
    }

    case 'REORDER_PANES': {
      const { sourcePaneId, targetPaneId } = action;
      if (sourcePaneId === targetPaneId) return state;
      const fromIndex = state.panes.findIndex((p) => p.id === sourcePaneId);
      const toIndex = state.panes.findIndex((p) => p.id === targetPaneId);
      if (fromIndex < 0 || toIndex < 0) return state;

      const nextPanes = [...state.panes];
      const [moved] = nextPanes.splice(fromIndex, 1);
      nextPanes.splice(toIndex, 0, moved);
      return {
        ...state,
        panes: nextPanes,
      };
    }

    case 'MOVE_PANE_BY': {
      const fromIndex = state.panes.findIndex((p) => p.id === action.paneId);
      if (fromIndex < 0) return state;
      const toIndex = fromIndex + action.delta;
      if (toIndex < 0 || toIndex >= state.panes.length) return state;

      const nextPanes = [...state.panes];
      const [moved] = nextPanes.splice(fromIndex, 1);
      nextPanes.splice(toIndex, 0, moved);
      return {
        ...state,
        panes: nextPanes,
      };
    }

    case 'SET_MAX_PANES': {
      const nextLimit = clampMaxPanes(action.maxPanes);
      if (nextLimit === state.maxPanes && state.panes.length <= nextLimit) {
        return state;
      }
      if (state.panes.length <= nextLimit) {
        return { ...state, maxPanes: nextLimit };
      }

      // Trim excess panes: drop least-recently-focused unpinned panes first,
      // then least-recently-focused panes, always keeping the active pane.
      const keepIds = new Set<string>([state.activePaneId]);
      const candidates = [...state.panes].filter((p) => p.id !== state.activePaneId);
      // Sort candidates by priority to KEEP: pinned first, then most-recently-focused.
      candidates.sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return state.focusOrder.indexOf(b.id) - state.focusOrder.indexOf(a.id);
      });
      for (const pane of candidates) {
        if (keepIds.size >= nextLimit) break;
        keepIds.add(pane.id);
      }

      const trimmed = normalizeWidths(state.panes.filter((p) => keepIds.has(p.id)));
      const nextFocusOrder = state.focusOrder.filter((id) => keepIds.has(id));
      return {
        ...state,
        panes: trimmed,
        focusOrder: nextFocusOrder.length > 0 ? nextFocusOrder : [state.activePaneId],
        maxPanes: nextLimit,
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
      const surviving: PaneState[] = [];

      for (const p of state.panes) {
        if (!p.stack.some((s) => surfaceReferencesRecipe(s, action.recipeId))) {
          surviving.push(p);
          continue;
        }
        changed = true;
        // Standalone cooking-guide pane for deleted recipe: drop if other panes exist.
        if (getRootTab(p) === null && state.panes.length > 1) {
          continue;
        }
        surviving.push({
          ...p,
          stack: [{ kind: 'tab' as const, tab: 'recipes' as TabType }],
        });
      }

      if (!changed) return state;
      const finalPanes =
        surviving.length > 0
          ? normalizeWidths(surviving)
          : [
              {
                id: state.panes[0].id,
                stack: [{ kind: 'tab' as const, tab: 'recipes' as TabType }],
                pinned: false,
                widthPct: 100,
              },
            ];
      const nextActiveId = finalPanes.some((p) => p.id === state.activePaneId)
        ? state.activePaneId
        : finalPanes[finalPanes.length - 1].id;
      const nextFocusOrder = state.focusOrder.filter((id) =>
        finalPanes.some((p) => p.id === id)
      );

      return {
        ...state,
        panes: finalPanes,
        activePaneId: nextActiveId,
        focusOrder: nextFocusOrder.length > 0 ? nextFocusOrder : [nextActiveId],
      };
    }

    case 'RESET_WORKSPACE':
      return createDefaultState(state.maxPanes);

    default:
      return state;
  }
}

export function useWorkspace(maxPanes: number = DEFAULT_WORKSPACE_PANES) {
  const [internal, dispatch] = useReducer(workspaceReducer, maxPanes, createInitialState);
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    dispatch({ type: 'SET_MAX_PANES', maxPanes });
  }, [maxPanes]);

  const state: WorkspaceState = useMemo(
    () => ({
      panes: internal.panes,
      activePaneId: internal.activePaneId,
    }),
    [internal.panes, internal.activePaneId]
  );

  // Persist `{ rootTab, pinned, widthPct }[]` + activeIndex under `kukito_workspace_v1`
  // (debounced). Standalone cooking-guide panes and transient stacks are excluded
  // so reloads only restore root tabs.
  const persistedPayloadKey = useMemo(() => {
    const tabPanes = internal.panes.filter((p) => getRootTab(p) !== null);
    if (tabPanes.length === 0) {
      return JSON.stringify({
        version: 1 as const,
        activeIndex: 0,
        panes: [{ rootTab: 'pantry' as TabType, pinned: false, widthPct: 100 }],
      });
    }
    const normalizedTabPanes = normalizeWidths(tabPanes);
    const activeTabIdx = normalizedTabPanes.findIndex(
      (p) => p.id === internal.activePaneId
    );
    return JSON.stringify({
      version: 1 as const,
      activeIndex: activeTabIdx >= 0 ? activeTabIdx : 0,
      panes: normalizedTabPanes.map((p) => ({
        rootTab: getRootTab(p) as TabType,
        pinned: p.pinned,
        widthPct: Number(p.widthPct.toFixed(3)),
      })),
    });
  }, [internal.panes, internal.activePaneId]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      storageService.setWorkspaceLayout(JSON.parse(persistedPayloadKey));
    }, PERSIST_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [persistedPayloadKey]);

  const activePane =
    state.panes.find((p) => p.id === state.activePaneId) ?? state.panes[0];
  const activeSurface: Surface = getTopSurface(activePane);
  const firstTabPane = state.panes.find((p) => getRootTab(p) !== null);
  const activeTab: TabType =
    getRootTab(activePane) ?? (firstTabPane ? getRootTab(firstTabPane) : null) ?? 'recipes';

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

  const finishCookingGuidePane = useCallback((paneId: string) => {
    dispatch({ type: 'FINISH_COOKING_GUIDE_PANE', paneId });
  }, []);

  const pushSurface = useCallback((surface: DockableSurface, paneId?: string) => {
    dispatch({ type: 'PUSH_SURFACE', surface, paneId });
  }, []);

  const openCookingGuidePane = useCallback((recipeId: string) => {
    dispatch({ type: 'OPEN_COOKING_GUIDE_PANE', recipeId });
  }, []);

  const popSurface = useCallback((paneId?: string) => {
    dispatch({ type: 'POP_SURFACE', paneId });
  }, []);

  const resizePanes = useCallback((widths: number[]) => {
    dispatch({ type: 'RESIZE_PANES', widths });
  }, []);

  const resizeAdjacent = useCallback(
    (leftIndex: number, leftPct: number, rightPct: number) => {
      dispatch({ type: 'RESIZE_ADJACENT', leftIndex, leftPct, rightPct });
    },
    []
  );

  const reorderPanes = useCallback((sourcePaneId: string, targetPaneId: string) => {
    dispatch({ type: 'REORDER_PANES', sourcePaneId, targetPaneId });
  }, []);

  const movePaneBy = useCallback((paneId: string, delta: -1 | 1) => {
    dispatch({ type: 'MOVE_PANE_BY', paneId, delta });
  }, []);

  const resetPaneToTab = useCallback((paneId: string, tab: TabType) => {
    dispatch({ type: 'RESET_PANE_TO_TAB', paneId, tab });
  }, []);

  const clearRecipe = useCallback((recipeId: string) => {
    dispatch({ type: 'CLEAR_RECIPE', recipeId });
  }, []);

  const resetWorkspace = useCallback(() => {
    dispatch({ type: 'RESET_WORKSPACE' });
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
    finishCookingGuidePane,
    pushSurface,
    openCookingGuidePane,
    popSurface,
    resizePanes,
    resizeAdjacent,
    reorderPanes,
    movePaneBy,
    resetPaneToTab,
    clearRecipe,
    resetWorkspace,
  };
}
