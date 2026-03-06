import { useCallback, useEffect, useRef } from 'react';

const DRAG_ACTIVATION_DELAY = 200;
const SCROLL_ACTIVATION_THRESHOLD = 8;

interface TouchState {
  startX: number;
  startY: number;
  startTime: number;
  isScrolling: boolean;
  lastX: number;
  lastY: number;
}

function findScrollableParent(element: HTMLElement | null): HTMLElement | null {
  let current = element;
  while (current) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      current.scrollHeight > current.clientHeight
    ) {
      return current;
    }

    if (
      current.hasAttribute('data-slot') &&
      current.getAttribute('data-slot') === 'scroll-area-viewport'
    ) {
      return current;
    }

    current = current.parentElement;
  }

  return null;
}

export function useTouchScrollPassthrough(
  nodeRef: React.RefObject<HTMLDivElement | null>,
  canDrag: boolean,
  isMoveDragging: boolean
) {
  const touchStateRef = useRef<TouchState | null>(null);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!canDrag) return;
      const touch = e.touches[0];
      if (!touch) return;

      touchStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        isScrolling: false,
        lastX: touch.clientX,
        lastY: touch.clientY
      };
    },
    [canDrag]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      const state = touchStateRef.current;
      if (!state || !canDrag) return;

      const touch = e.touches[0];
      if (!touch) return;

      const deltaX = touch.clientX - state.startX;
      const deltaY = touch.clientY - state.startY;
      const elapsed = Date.now() - state.startTime;

      if (!state.isScrolling && elapsed < DRAG_ACTIVATION_DELAY) {
        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        if (distance > SCROLL_ACTIVATION_THRESHOLD) {
          state.isScrolling = true;
        }
      }

      if (state.isScrolling) {
        const scrollDeltaX = state.lastX - touch.clientX;
        const scrollDeltaY = state.lastY - touch.clientY;
        state.lastX = touch.clientX;
        state.lastY = touch.clientY;

        const scrollable = findScrollableParent(nodeRef.current);
        if (scrollable) {
          if (scrollDeltaX !== 0) scrollable.scrollLeft += scrollDeltaX;
          if (scrollDeltaY !== 0) scrollable.scrollTop += scrollDeltaY;
        }
      }
    },
    [canDrag, nodeRef]
  );

  const handleTouchEnd = useCallback(() => {
    touchStateRef.current = null;
  }, []);

  useEffect(() => {
    if (isMoveDragging) {
      touchStateRef.current = null;
    }
  }, [isMoveDragging]);

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd
  };
}
