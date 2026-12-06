import React from 'react';
import { Recipe } from '../../types';
import { PaneHeader } from './PaneHeader';
import { SurfaceHost, SurfaceHostProps } from './SurfaceHost';
import { PaneState, getSurfaceTitle, getTopSurface } from './types';

export interface PaneProps {
  pane: PaneState;
  isActive: boolean;
  showActiveRing: boolean;
  hostProps: Omit<SurfaceHostProps, 'surface' | 'onPopSurface'>;
  resolveRecipe?: (recipeId: string) => Recipe | undefined;
  onFocus: (paneId: string) => void;
  onTogglePin: (paneId: string) => void;
  onClose: (paneId: string) => void;
  onPop: (paneId: string) => void;
}

/**
 * Single dockable workspace pane on wide viewports (lg+).
 * Marked as a Tailwind CSS `@container` so inner grids adapt to pane width
 * rather than viewport width.
 */
export const Pane: React.FC<PaneProps> = ({
  pane,
  isActive,
  showActiveRing,
  hostProps,
  resolveRecipe,
  onFocus,
  onTogglePin,
  onClose,
  onPop,
}) => {
  const topSurface = getTopSurface(pane);
  const title = getSurfaceTitle(topSurface, resolveRecipe);

  return (
    <section
      data-pane-id={pane.id}
      data-pane-active={isActive ? 'true' : 'false'}
      data-pane-pinned={pane.pinned ? 'true' : 'false'}
      aria-label={title}
      onPointerDown={() => onFocus(pane.id)}
      className={`flex h-full min-h-0 min-w-0 flex-col bg-background overflow-hidden ${
        showActiveRing && isActive ? 'ring-1 ring-inset ring-primary/30' : ''
      }`}
    >
      <PaneHeader
        title={title}
        isActive={isActive}
        isPinned={pane.pinned}
        canPop={pane.stack.length > 1}
        onPop={() => onPop(pane.id)}
        onTogglePin={() => onTogglePin(pane.id)}
        onClose={() => onClose(pane.id)}
      />

      <div className="flex-1 min-h-0 overflow-y-auto px-4 @container">
        <SurfaceHost
          surface={topSurface}
          onPopSurface={() => onPop(pane.id)}
          onCloseSurface={() => onClose(pane.id)}
          {...hostProps}
        />
      </div>
    </section>
  );
};
