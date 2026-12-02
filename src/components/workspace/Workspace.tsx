import React from 'react';
import { Recipe } from '../../types';
import { Pane } from './Pane';
import { SurfaceHost, SurfaceHostProps } from './SurfaceHost';
import { WorkspaceState, getRootTab } from './types';

export interface WorkspaceProps extends Omit<SurfaceHostProps, 'surface' | 'onPopSurface'> {
  state: WorkspaceState;
  isWide: boolean;
  resolveRecipe?: (recipeId: string) => Recipe | undefined;
  onFocusPane: (paneId: string) => void;
  onTogglePin: (paneId: string) => void;
  onClosePane: (paneId: string) => void;
  onPopSurface: (paneId: string) => void;
}

/**
 * Adaptive workspace container:
 * - Wide (`lg+`, >= 1024px): 1..3 dockable panes in a horizontal CSS grid with
 *   pane headers (title, pin, close).
 * - Narrow (`< 1024px`): single centered column, no pin/pane chrome, preserving
 *   the phone experience verbatim while keeping wide layout state dormant.
 */
export const Workspace: React.FC<WorkspaceProps> = ({
  state,
  isWide,
  resolveRecipe,
  onFocusPane,
  onTogglePin,
  onClosePane,
  onPopSurface,
  ...hostProps
}) => {
  const activePane =
    state.panes.find((pane) => pane.id === state.activePaneId) ?? state.panes[0];

  if (!isWide) {
    // Below `lg`, render only the active pane's root tab with no pin/pane chrome.
    // Non-tab surfaces pushed on wide screens fall back to modals in `App.tsx`.
    const rootSurface = { kind: 'tab' as const, tab: getRootTab(activePane) };
    return (
      <main className="flex-1 min-h-0 overflow-y-auto w-full max-w-md mx-auto px-4 @container">
        <SurfaceHost
          surface={rootSurface}
          onPopSurface={() => onPopSurface(activePane.id)}
          {...hostProps}
        />
      </main>
    );
  }

  return (
    <main
      data-workspace-wide="true"
      className="flex-1 min-h-0 w-full grid overflow-hidden divide-x divide-border"
      style={{
        gridTemplateColumns: state.panes
          .map((pane) => `minmax(0, ${pane.widthPct}fr)`)
          .join(' '),
      }}
    >
      {state.panes.map((pane) => (
        <Pane
          key={pane.id}
          pane={pane}
          isActive={pane.id === state.activePaneId}
          showActiveRing={state.panes.length > 1}
          hostProps={hostProps}
          resolveRecipe={resolveRecipe}
          onFocus={onFocusPane}
          onTogglePin={onTogglePin}
          onClose={onClosePane}
          onPop={onPopSurface}
        />
      ))}
    </main>
  );
};
