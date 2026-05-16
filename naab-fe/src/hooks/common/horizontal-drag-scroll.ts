import type { MouseEvent, PointerEvent, RefObject } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SCROLL_EDGE_EPSILON,
  getMaxScrollLeft,
  getNormalizedScrollLeft,
  getRawScrollLeft
} from '@/utils/common/rtl-scroll';

interface DragScrollState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startScrollLeft: number;
  didMove: boolean;
}

interface HorizontalDragScrollBindings {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
}

interface HorizontalDragScroll {
  isDragging: boolean;
  bindDragScroll: HorizontalDragScrollBindings;
}

const DRAG_START_THRESHOLD_PX = 3;

export function useHorizontalDragScroll(
  containerRef: RefObject<HTMLElement | null>,
  enabled: boolean
): HorizontalDragScroll {
  const dragStateRef = useRef<DragScrollState | null>(null);
  const suppressNextClickRef = useRef(false);
  const suppressClickCleanupTimeoutRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const clearSuppressClickCleanup = useCallback(() => {
    if (suppressClickCleanupTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(suppressClickCleanupTimeoutRef.current);
    suppressClickCleanupTimeoutRef.current = null;
  }, []);

  const finishDrag = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const dragState = dragStateRef.current;
      if (!dragState || dragState.pointerId !== event.pointerId) {
        return;
      }

      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      clearSuppressClickCleanup();
      suppressNextClickRef.current = dragState.didMove;
      suppressClickCleanupTimeoutRef.current = window.setTimeout(() => {
        suppressClickCleanupTimeoutRef.current = null;
        suppressNextClickRef.current = false;
      }, 0);
      dragStateRef.current = null;
      setIsDragging(false);
    },
    [clearSuppressClickCleanup]
  );

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!enabled || event.pointerType !== 'mouse' || event.button !== 0) {
        return;
      }

      const container = containerRef.current;
      if (!container || getMaxScrollLeft(container) <= SCROLL_EDGE_EPSILON) {
        return;
      }

      dragStateRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startScrollLeft: getNormalizedScrollLeft(container),
        didMove: false
      };

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        void 0;
      }
    },
    [containerRef, enabled]
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const dragState = dragStateRef.current;
      const container = containerRef.current;
      if (!dragState || dragState.pointerId !== event.pointerId || !container) {
        return;
      }

      const deltaX = event.clientX - dragState.startClientX;
      const deltaY = event.clientY - dragState.startClientY;
      if (!dragState.didMove) {
        const distance = Math.hypot(deltaX, deltaY);
        if (distance < DRAG_START_THRESHOLD_PX) {
          return;
        }

        dragState.didMove = true;
        setIsDragging(true);
      }

      const maxScrollLeft = getMaxScrollLeft(container);
      const nextScrollLeft = Math.min(
        maxScrollLeft,
        Math.max(0, dragState.startScrollLeft - deltaX)
      );

      container.scrollLeft = getRawScrollLeft(container, nextScrollLeft);
      event.preventDefault();
    },
    [containerRef]
  );

  const onClickCapture = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (!suppressNextClickRef.current) {
        return;
      }

      clearSuppressClickCleanup();
      suppressNextClickRef.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
    [clearSuppressClickCleanup]
  );

  useEffect(
    () => () => {
      clearSuppressClickCleanup();
    },
    [clearSuppressClickCleanup]
  );

  return {
    isDragging,
    bindDragScroll: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
      onClickCapture
    }
  };
}
