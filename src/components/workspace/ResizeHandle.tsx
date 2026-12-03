import React, { useRef, useState } from 'react';

export const RESIZE_HANDLE_PX = 8;
export const MIN_PANE_WIDTH_PX = 320;

export interface ResizeHandleProps {
  leftIndex: number;
  leftPct: number;
  rightPct: number;
  paneCount: number;
  getContainerWidth: () => number;
  onResizeAdjacent: (leftIndex: number, leftPct: number, rightPct: number) => void;
}

function computeMinPct(availableWidth: number, pairTotal: number): number {
  if (availableWidth <= 0) return Math.min(20, pairTotal / 2);
  const rawMinPct = (MIN_PANE_WIDTH_PX / availableWidth) * 100;
  return Math.min(rawMinPct, pairTotal / 2);
}

/**
 * Interactive 8px vertical resize divider between two adjacent panes.
 * Supports pointer dragging (clamped to `320px` minimum per pane) and keyboard
 * adjustments (`ArrowLeft`/`ArrowRight` by 2%, `Home`/`End` to clamp bounds).
 */
export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  leftIndex,
  leftPct,
  rightPct,
  paneCount,
  getContainerWidth,
  onResizeAdjacent,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    startX: number;
    startLeftPct: number;
    pairTotal: number;
    availableWidth: number;
    minPct: number;
  } | null>(null);

  const pairTotal = leftPct + rightPct;
  const availableWidth = Math.max(
    1,
    getContainerWidth() - Math.max(0, paneCount - 1) * RESIZE_HANDLE_PX
  );
  const minPct = computeMinPct(availableWidth, pairTotal);
  const maxPct = Math.max(minPct, pairTotal - minPct);

  const clampLeft = (next: number, min: number, max: number) =>
    Math.min(Math.max(next, min), max);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);

    const width = Math.max(
      1,
      getContainerWidth() - Math.max(0, paneCount - 1) * RESIZE_HANDLE_PX
    );
    const min = computeMinPct(width, pairTotal);

    dragStateRef.current = {
      startX: event.clientX,
      startLeftPct: leftPct,
      pairTotal,
      availableWidth: width,
      minPct: min,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const deltaX = event.clientX - drag.startX;
    const deltaPct = (deltaX / drag.availableWidth) * 100;
    const nextLeft = clampLeft(
      drag.startLeftPct + deltaPct,
      drag.minPct,
      drag.pairTotal - drag.minPct
    );
    onResizeAdjacent(leftIndex, nextLeft, drag.pairTotal - nextLeft);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    dragStateRef.current = null;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 2;
    let nextLeft: number | null = null;

    if (event.key === 'ArrowLeft') {
      nextLeft = clampLeft(leftPct - step, minPct, maxPct);
    } else if (event.key === 'ArrowRight') {
      nextLeft = clampLeft(leftPct + step, minPct, maxPct);
    } else if (event.key === 'Home') {
      nextLeft = minPct;
    } else if (event.key === 'End') {
      nextLeft = maxPct;
    }

    if (nextLeft === null) return;
    event.preventDefault();
    onResizeAdjacent(leftIndex, nextLeft, pairTotal - nextLeft);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panes"
      aria-valuemin={Math.round(minPct)}
      aria-valuemax={Math.round(maxPct)}
      aria-valuenow={Math.round(leftPct)}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={handleKeyDown}
      className={`group relative flex w-2 h-full items-center justify-center cursor-col-resize touch-none select-none bg-border/60 hover:bg-primary/25 focus:outline-none focus-visible:bg-primary/30 transition-colors ${
        isDragging ? 'bg-primary/35' : ''
      }`}
    >
      <div
        className={`w-0.5 h-10 rounded-full transition-colors ${
          isDragging
            ? 'bg-primary'
            : 'bg-border-strong group-hover:bg-primary group-focus-visible:bg-primary'
        }`}
      />
    </div>
  );
};
