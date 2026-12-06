import React from 'react';
import { ChevronLeft, GripVertical, Pin, PinOff, X } from 'lucide-react';

export interface PaneHeaderProps {
  paneId: string;
  title: string;
  isActive: boolean;
  isPinned: boolean;
  canPop: boolean;
  canReorder: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onPop: () => void;
  onTogglePin: () => void;
  onClose: () => void;
  onDragStart: (paneId: string, event: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
}

/**
 * Chrome bar rendered at the top of each workspace pane on wide viewports (lg+).
 * Shows optional reorder grip (drag or ArrowLeft/ArrowRight), back button for
 * pushed surfaces, truncated title, pin toggle, and close button.
 */
export const PaneHeader: React.FC<PaneHeaderProps> = ({
  paneId,
  title,
  isActive,
  isPinned,
  canPop,
  canReorder,
  canMoveLeft,
  canMoveRight,
  onPop,
  onTogglePin,
  onClose,
  onDragStart,
  onDragEnd,
  onMoveLeft,
  onMoveRight,
}) => {
  const handleGripKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowLeft' && canMoveLeft) {
      event.preventDefault();
      onMoveLeft();
    } else if (event.key === 'ArrowRight' && canMoveRight) {
      event.preventDefault();
      onMoveRight();
    }
  };

  return (
    <div
      draggable={canReorder}
      onDragStart={(e) => {
        if (!canReorder) return;
        onDragStart(paneId, e);
      }}
      onDragEnd={onDragEnd}
      className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2 border-b transition-colors select-none ${
        canReorder ? 'cursor-grab active:cursor-grabbing' : ''
      } ${
        isActive
          ? 'bg-surface border-primary/40'
          : 'bg-surface-sunken/60 border-border'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {canReorder && (
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleGripKeyDown}
            aria-label={`Reorder ${title} pane (drag or press Left/Right arrows)`}
            title="Drag header or press Left/Right arrows to reorder"
            className="p-0.5 rounded text-subtle-foreground hover:text-foreground hover:bg-surface-raised focus:outline-none focus-visible:ring-1 focus-visible:ring-ring shrink-0 cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
        )}
        {canPop && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPop();
            }}
            aria-label="Back"
            title="Back"
            className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        )}
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            isActive ? 'bg-primary' : 'bg-border-strong'
          }`}
          aria-hidden="true"
        />
        <span className="text-xs font-bold text-foreground truncate">{title}</span>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin();
          }}
          aria-pressed={isPinned}
          aria-label={isPinned ? 'Unpin pane' : 'Pin pane'}
          title={isPinned ? 'Unpin pane' : 'Pin pane'}
          className={`p-1 rounded-lg transition-colors ${
            isPinned
              ? 'bg-primary/15 text-primary-text hover:bg-primary/25'
              : 'text-muted-foreground hover:text-foreground hover:bg-surface-raised'
          }`}
        >
          {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Close pane"
          title="Close pane"
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-raised transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
