import React, { useState } from 'react';
import { Recipe } from '../../types';
import { PaneHeader } from './PaneHeader';
import { SurfaceHost, SurfaceHostProps } from './SurfaceHost';
import { PaneState, getSurfaceTitle, getTopSurface } from './types';

export interface PaneProps {
  pane: PaneState;
  paneIndex: number;
  paneCount: number;
  isActive: boolean;
  showActiveRing: boolean;
  draggingPaneId: string | null;
  hostProps: Omit<
    SurfaceHostProps,
    'surface' | 'onPopSurface' | 'onCloseSurface' | 'onFinishCookingGuide'
  >;
  resolveRecipe?: (recipeId: string) => Recipe | undefined;
  onFocus: (paneId: string) => void;
  onTogglePin: (paneId: string) => void;
  onClose: (paneId: string) => void;
  onFinishCookingGuide: (paneId: string) => void;
  onPop: (paneId: string) => void;
  onDragStartPane: (paneId: string, event: React.DragEvent<HTMLDivElement>) => void;
  onDragEndPane: () => void;
  onDropPane: (targetPaneId: string, event: React.DragEvent<HTMLElement>) => void;
  onMovePaneBy: (paneId: string, delta: -1 | 1) => void;
}

/**
 * Single dockable workspace pane on wide viewports (lg+).
 * Marked as a Tailwind CSS `@container` so inner grids adapt to pane width
 * rather than viewport width. Supports drag-and-drop reordering.
 */
export const Pane: React.FC<PaneProps> = ({
  pane,
  paneIndex,
  paneCount,
  isActive,
  showActiveRing,
  draggingPaneId,
  hostProps,
  resolveRecipe,
  onFocus,
  onTogglePin,
  onClose,
  onFinishCookingGuide,
  onPop,
  onDragStartPane,
  onDragEndPane,
  onDropPane,
  onMovePaneBy,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const topSurface = getTopSurface(pane);
  const title = getSurfaceTitle(topSurface, resolveRecipe);
  const isBeingDragged = draggingPaneId === pane.id;
  const canReorder = paneCount > 1;

  return (
    <section
      data-pane-id={pane.id}
      data-pane-active={isActive ? 'true' : 'false'}
      data-pane-pinned={pane.pinned ? 'true' : 'false'}
      aria-label={title}
      onPointerDown={() => onFocus(pane.id)}
      onDragOver={(e) => {
        if (!canReorder || draggingPaneId === pane.id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        onDropPane(pane.id, e);
      }}
      className={`flex h-full min-h-0 min-w-0 flex-col bg-background overflow-hidden transition-opacity ${
        isBeingDragged ? 'opacity-60' : ''
      } ${
        isDragOver
          ? 'ring-2 ring-inset ring-primary/70 bg-primary/5'
          : showActiveRing && isActive
            ? 'ring-1 ring-inset ring-primary/30'
            : ''
      }`}
    >
      <PaneHeader
        paneId={pane.id}
        title={title}
        isActive={isActive}
        isPinned={pane.pinned}
        canPop={pane.stack.length > 1}
        canReorder={canReorder}
        canMoveLeft={paneIndex > 0}
        canMoveRight={paneIndex < paneCount - 1}
        onPop={() => onPop(pane.id)}
        onTogglePin={() => onTogglePin(pane.id)}
        onClose={() => onClose(pane.id)}
        onDragStart={onDragStartPane}
        onDragEnd={onDragEndPane}
        onMoveLeft={() => onMovePaneBy(pane.id, -1)}
        onMoveRight={() => onMovePaneBy(pane.id, 1)}
      />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 @container">
        <SurfaceHost
          surface={topSurface}
          onPopSurface={() => onPop(pane.id)}
          onCloseSurface={() => onClose(pane.id)}
          onFinishCookingGuide={() => onFinishCookingGuide(pane.id)}
          {...hostProps}
        />
      </div>
    </section>
  );
};
