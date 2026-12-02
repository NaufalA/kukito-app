import React from 'react';
import { SurfaceHost, SurfaceHostProps } from './SurfaceHost';
import { WorkspaceState, getTopSurface } from './types';

export interface WorkspaceProps extends Omit<SurfaceHostProps, 'surface' | 'onPopSurface'> {
  state: WorkspaceState;
  onPopSurface?: (paneId: string) => void;
}

/**
 * Workspace host container.
 *
 * Phase 14: renders a single pane at all widths with no pin/resize chrome so
 * visual output and behavior remain identical while routing every tab through
 * `SurfaceHost`. Multi-pane layout arrives in Phase 15a.
 */
export const Workspace: React.FC<WorkspaceProps> = ({
  state,
  onPopSurface,
  ...hostProps
}) => {
  const activePane =
    state.panes.find((pane) => pane.id === state.activePaneId) ?? state.panes[0];
  const activeSurface = getTopSurface(activePane);

  return (
    <main className="flex-1 min-h-0 overflow-y-auto w-full max-w-md mx-auto px-4">
      <SurfaceHost
        surface={activeSurface}
        onPopSurface={onPopSurface ? () => onPopSurface(activePane.id) : undefined}
        {...hostProps}
      />
    </main>
  );
};
