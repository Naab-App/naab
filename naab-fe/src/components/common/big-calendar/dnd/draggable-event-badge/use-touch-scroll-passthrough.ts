import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject, TouchEvent } from 'react';
import type { TouchState } from '@/@types/common/components/big-calendar/dnd/draggable-event-badge/use-touch-scroll-passthrough';
import {
  CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS,
  CALENDAR_TOUCH_DRAG_HOLD_TOLERANCE_PX,
  CALENDAR_TOUCH_HOLD_FEEDBACK_LEAD_MS
} from '@/constants/common/big-calendar-dnd';

const SCROLL_THRESHOLD_PX = 8;
const HOLD_FEEDBACK_DELAY_MS = Math.max(
  0,
  CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS - CALENDAR_TOUCH_HOLD_FEEDBACK_LEAD_MS
);

function findScrollableParent(el: HTMLElement | null): HTMLElement | null {
  for (let node = el; node; node = node.parentElement) {
    const { overflowY } = window.getComputedStyle(node);
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
    if (node.dataset.slot === 'scroll-area-viewport') return node;
  }
  return null;
}

interface UseTouchScrollPassthroughOptions {
  shouldIgnoreTouch?: (target: EventTarget | null) => boolean;
}

export function useTouchScrollPassthrough(
  nodeRef: RefObject<HTMLDivElement | null>,
  canDrag: boolean,
  isMoveDragging: boolean,
  options?: UseTouchScrollPassthroughOptions
) {
  const touchStateRef = useRef<TouchState | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isTouchHoldFeedback, setIsTouchHoldFeedback] = useState(false);
  const shouldIgnoreTouch = options?.shouldIgnoreTouch;

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current === null) return;
    clearTimeout(holdTimerRef.current);
    holdTimerRef.current = null;
  }, []);

  const clearHoldFeedback = useCallback(() => {
    clearHoldTimer();
    setIsTouchHoldFeedback(false);
  }, [clearHoldTimer]);

  const scheduleHoldFeedback = useCallback(() => {
    clearHoldTimer();
    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      const state = touchStateRef.current;
      if (state && !state.isScrolling) setIsTouchHoldFeedback(true);
    }, HOLD_FEEDBACK_DELAY_MS);
  }, [clearHoldTimer]);

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (!canDrag || shouldIgnoreTouch?.(e.target)) return;
      const touch = e.touches[0];
      if (!touch) return;

      clearHoldFeedback();
      touchStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: Date.now(),
        isScrolling: false,
        lastX: touch.clientX,
        lastY: touch.clientY
      };
      scheduleHoldFeedback();
    },
    [canDrag, clearHoldFeedback, scheduleHoldFeedback, shouldIgnoreTouch]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      const state = touchStateRef.current;
      if (!state || !canDrag || shouldIgnoreTouch?.(e.target)) return;

      const touch = e.touches[0];
      if (!touch) return;

      const holdDistance = Math.hypot(
        touch.clientX - state.startX,
        touch.clientY - state.startY
      );

      if (holdDistance > CALENDAR_TOUCH_DRAG_HOLD_TOLERANCE_PX) {
        clearHoldFeedback();
      }

      if (
        !state.isScrolling &&
        Date.now() - state.startTime < CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS &&
        holdDistance > SCROLL_THRESHOLD_PX
      ) {
        state.isScrolling = true;
        clearHoldFeedback();
      }

      if (!state.isScrolling) return;

      const scrollable = findScrollableParent(nodeRef.current);
      if (!scrollable) return;

      const dx = state.lastX - touch.clientX;
      const dy = state.lastY - touch.clientY;
      state.lastX = touch.clientX;
      state.lastY = touch.clientY;
      if (dx) scrollable.scrollLeft += dx;
      if (dy) scrollable.scrollTop += dy;
    },
    [canDrag, clearHoldFeedback, nodeRef, shouldIgnoreTouch]
  );

  const handleTouchEnd = useCallback(() => {
    touchStateRef.current = null;
    clearHoldFeedback();
  }, [clearHoldFeedback]);

  useEffect(() => {
    if (!isMoveDragging) {
      setIsTouchHoldFeedback(false);
      return;
    }
    touchStateRef.current = null;
    clearHoldTimer();
    setIsTouchHoldFeedback(true);
  }, [isMoveDragging, clearHoldTimer]);

  useEffect(() => () => clearHoldFeedback(), [clearHoldFeedback]);

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    isTouchHoldFeedback
  };
}
