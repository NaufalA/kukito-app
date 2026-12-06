import React, { useRef, useCallback, useState } from 'react';
import { Recipe } from '../../types';
import { Pane } from './Pane';
import { ResizeHandle, RESIZE_HANDLE_PX } from './ResizeHandle';
import { SurfaceHost, SurfaceHostProps } from './SurfaceHost';
import { WorkspaceState, getRootTab } from './types';

export interface WorkspaceProps
  extends Omit<
    SurfaceHostProps,
    'surface' | 'onPopSurface' | 'onCloseSurface' | 'onFinishCookingGuide'
  > {
  state: WorkspaceState;
  isWide: boolean;
  resolveRecipe?: (recipeId: string) => Recipe | undefined;
  onFocusPane: (paneId: string) => void;
  onTogglePin: (paneId: string) => void;
  onClosePane: (paneId: string) => void;
  onFinishCookingGuidePane: (paneId: string) => void;
  onPopSurface: (paneId: string) => void;
  onResizeAdjacent: (leftIndex: number, leftPct: number, rightPct: number) => void;
  onReorderPanes: (sourcePaneId: string, targetPaneId: string) => void;
  onMovePaneBy: (paneId: string, delta: -1 | 1) => void;
}

/**
 * Adaptive workspace container:
 * - Wide (`lg+`, >= 1024px): 1..maxPanes dockable, reorderable panes in a
 *   horizontal CSS grid with pane headers (grip, title, pin, close) and 8px
 *   drag/keyboard resize handles. Single pane centers at 70% width; multi-pane
 *   uses full width.
 * - Narrow (`< 1024px`): single centered column, no pin/pane/resize chrome,
 *   preserving the phone experience verbatim while keeping wide layout state dormant.
 */
export const Workspace: React.FC<WorkspaceProps> = ({
  state,
  isWide,
  resolveRecipe,
  onFocusPane,
  onTogglePin,
  onClosePane,
  onFinishCookingGuidePane,
  onPopSurface,
  onResizeAdjacent,
  onReorderPanes,
  onMovePaneBy,
  ...hostProps
}) => {
  const gridRef = useRef<HTMLElement>(null);
  const [draggingPaneId, setDraggingPaneId] = useState<string | null>(null);

  const getContainerWidth = useCallback(
    () => gridRef.current?.clientWidth ?? 0,
    []
  );

  const handleDragStartPane = useCallback(
    (paneId: string, event: React.DragEvent<HTMLDivElement>) => {
      setDraggingPaneId(paneId);
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', paneId);
    },
    []
  );

  const handleDragEndPane = useCallback(() => {
    setDraggingPaneId(null);
  }, []);

  const handleDropPane = useCallback(
    (targetPaneId: string, event: React.DragEvent<HTMLElement>) => {
      const sourcePaneId =
        draggingPaneId || event.dataTransfer.getData('text/plain');
      setDraggingPaneId(null);
      if (sourcePaneId && sourcePaneId !== targetPaneId) {
        onReorderPanes(sourcePaneId, targetPaneId);
      }
    },
    [draggingPaneId, onReorderPanes]
  );

  const activePane =
    state.panes.find((pane) => pane.id === state.activePaneId) ?? state.panes[0];

  if (!isWide) {
    // Below `lg`, render only the active pane's root tab with no pin/pane chrome.
    // Non-tab surfaces pushed on wide screens fall back to modals in `App.tsx`.
    const rootSurface = { kind: 'tab' as const, tab: getRootTab(activePane) ?? 'recipes' };
    return (
      <main className="flex-1 min-h-0 overflow-y-auto w-full max-w-md mx-auto px-4 @container">
        <SurfaceHost
          surface={rootSurface}
          onPopSurface={() => onPopSurface(activePane.id)}
          onCloseSurface={() => onClosePane(activePane.id)}
          onFinishCookingGuide={() => onFinishCookingGuidePane(activePane.id)}
          {...hostProps}
        />
      </main>
    );
  }

  const gridColumns = state.panes
    .flatMap((pane, idx) => {
      const track = `minmax(0, ${pane.widthPct}fr)`;
      return idx < state.panes.length - 1 ? [track, `${RESIZE_HANDLE_PX}px`] : [track];
    })
    .join(' ');

  const wideWidthClass =
    state.panes.length === 1
      ? 'w-[70%] max-w-4xl mx-auto border-x border-border/60'
      : 'w-full';

  return (
    <main
      ref={gridRef}
      data-workspace-wide="true"
      className={`flex-1 min-h-0 ${wideWidthClass} grid overflow-hidden`}
      style={{ gridTemplateColumns: gridColumns }}
    >
      {state.panes.map((pane, idx) => (
        <React.Fragment key={pane.id}>
          <Pane
            pane={pane}
            paneIndex={idx}
            paneCount={state.panes.length}
            isActive={pane.id === state.activePaneId}
            showActiveRing={state.panes.length > 1}
            draggingPaneId={draggingPaneId}
            hostProps={hostProps}
            resolveRecipe={resolveRecipe}
            onFocus={onFocusPane}
            onTogglePin={onTogglePin}
            onClose={onClosePane}
            onFinishCookingGuide={onFinishCookingGuidePane}
            onPop={onPopSurface}
            onDragStartPane={handleDragStartPane}
            onDragEndPane={handleDragEndPane}
            onDropPane={handleDropPane}
            onMovePaneBy={onMovePaneBy}
          />
          {idx < state.panes.length - 1 && (
            <ResizeHandle
              leftIndex={idx}
              leftPct={pane.widthPct}
              rightPct={state.panes[idx + 1].widthPct}
              paneCount={state.panes.length}
              getContainerWidth={getContainerWidth}
              onResizeAdjacent={onResizeAdjacent}
            />
          )}
        </React.Fragment>
      ))}
    </main>
  );
};
