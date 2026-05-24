import type {
  MutableRefObject,
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent
} from 'react';
import { useCallback, useRef } from 'react';
import {
  type TouchPoint,
  type TouchTooltipGestureState,
  getNextTouchTooltipGestureState
} from '@/components/pages/_app/dashboard/total-visitors-section/chart-touch-gesture';

const IGNORE_EMULATED_MOUSE_MOVE_MS = 700;

function lockTooltipGesture(
  gestureStateRef: MutableRefObject<TouchTooltipGestureState>,
  startRef: MutableRefObject<TouchPoint>,
  point: TouchPoint
) {
  startRef.current = point;
  gestureStateRef.current = getNextTouchTooltipGestureState(
    'idle',
    point,
    point,
    { lockOnPress: true }
  );
}

export function useSectionContentTouchGesture() {
  const mousePosition = useRef({ x: 0, y: 0 });
  const touchGestureStart = useRef({ x: 0, y: 0 });
  const touchGestureStateRef = useRef<TouchTooltipGestureState>('idle');
  const touchInteractionActiveRef = useRef(false);
  const ignoreMouseMoveUntilRef = useRef(0);

  const armTouchWindow = useCallback(() => {
    touchInteractionActiveRef.current = true;
    ignoreMouseMoveUntilRef.current =
      Date.now() + IGNORE_EMULATED_MOUSE_MOVE_MS;
  }, []);

  const disarmTouchWindow = useCallback(() => {
    touchInteractionActiveRef.current = false;
    ignoreMouseMoveUntilRef.current =
      Date.now() + IGNORE_EMULATED_MOUSE_MOVE_MS;
    touchGestureStateRef.current = 'idle';
  }, []);

  const classifyTouchGesture = useCallback((point: TouchPoint) => {
    const nextState = getNextTouchTooltipGestureState(
      touchGestureStateRef.current,
      touchGestureStart.current,
      point
    );
    touchGestureStateRef.current = nextState;

    return nextState;
  }, []);

  const beginTouchAt = useCallback(
    (point: TouchPoint) => {
      mousePosition.current = point;
      armTouchWindow();
      lockTooltipGesture(touchGestureStateRef, touchGestureStart, point);
    },
    [armTouchWindow]
  );

  const handleFigurePointerDown = useCallback(
    (e: ReactPointerEvent) => {
      mousePosition.current = { x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'touch') {
        return;
      }

      beginTouchAt({ x: e.clientX, y: e.clientY });

      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    },
    [beginTouchAt]
  );

  const handleFigureTouchStart = useCallback(
    (e: ReactTouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;

      beginTouchAt({ x: touch.clientX, y: touch.clientY });
    },
    [beginTouchAt]
  );

  const handleTouchMove = useCallback(
    (point: TouchPoint, preventDefault: () => void) => {
      mousePosition.current = point;
      if (classifyTouchGesture(point) === 'tooltipLocked') {
        preventDefault();
      }
    },
    [classifyTouchGesture]
  );

  const handleFigurePointerMove = useCallback(
    (e: ReactPointerEvent) => {
      mousePosition.current = { x: e.clientX, y: e.clientY };
      if (e.pointerType !== 'touch') {
        return;
      }

      handleTouchMove({ x: e.clientX, y: e.clientY }, () => e.preventDefault());
    },
    [handleTouchMove]
  );

  const handleFigureTouchMove = useCallback(
    (e: ReactTouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;

      handleTouchMove(
        { x: touch.clientX, y: touch.clientY },
        () => e.preventDefault()
      );
    },
    [handleTouchMove]
  );

  const handleFigurePointerEnd = useCallback(
    (e: ReactPointerEvent) => {
      if (e.pointerType !== 'touch') {
        return;
      }

      disarmTouchWindow();

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [disarmTouchWindow]
  );

  const handleFigureTouchEnd = useCallback(() => {
    disarmTouchWindow();
  }, [disarmTouchWindow]);

  const shouldHandleMouseTooltipMove = useCallback(() => {
    const isTouchEventWindow =
      touchInteractionActiveRef.current ||
      Date.now() < ignoreMouseMoveUntilRef.current;
    if (!isTouchEventWindow) {
      return true;
    }

    return touchGestureStateRef.current === 'tooltipLocked';
  }, []);

  return {
    mousePosition,
    handleFigurePointerDown,
    handleFigurePointerMove,
    handleFigureTouchStart,
    handleFigureTouchMove,
    handleFigurePointerEnd,
    handleFigureTouchEnd,
    shouldHandleMouseTooltipMove
  };
}
