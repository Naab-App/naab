import type {
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent
} from 'react';
import { useCallback, useRef } from 'react';
import type { PanInfo } from 'motion/react';

type SwipeDirection = 'up' | 'down' | 'left' | 'right';

interface UseSwipeToDismissOptions {
  direction: SwipeDirection;
  onDismiss: () => void;
  velocityThreshold?: number;
  distanceThreshold?: number;
  disabled?: boolean;
}

interface SwipeToDismissResult {
  dragProps: {
    drag: 'x' | 'y';
    dragConstraints: {
      top?: number;
      bottom?: number;
      left?: number;
      right?: number;
    };
    dragElastic: {
      top?: number;
      bottom?: number;
      left?: number;
      right?: number;
    };
    onDragEnd: (
      event: MouseEvent | TouchEvent | PointerEvent,
      info: PanInfo
    ) => void;
    onPointerDownCapture?: (event: ReactPointerEvent<HTMLElement>) => void;
    onPointerMoveCapture?: (event: ReactPointerEvent<HTMLElement>) => void;
    onPointerUpCapture?: (event: ReactPointerEvent<HTMLElement>) => void;
    onPointerCancelCapture?: (event: ReactPointerEvent<HTMLElement>) => void;
    onTouchStartCapture?: (event: ReactTouchEvent<HTMLElement>) => void;
    onTouchMoveCapture?: (event: ReactTouchEvent<HTMLElement>) => void;
    onTouchEndCapture?: (event: ReactTouchEvent<HTMLElement>) => void;
    onTouchCancelCapture?: (event: ReactTouchEvent<HTMLElement>) => void;
  };
  handleDragEnd: (
    event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => void;
}

const DEFAULT_VELOCITY_THRESHOLD = 300;
const DEFAULT_DISTANCE_THRESHOLD = 60;
const POINTER_LOCK_THRESHOLD = 10;
const SCROLL_EDGE_EPSILON = 1;

interface SwipeGestureState {
  startX: number;
  startY: number;
  startTime: number;
  directionLocked: boolean;
  directionMatches: boolean;
  scrollContainer: HTMLElement | null;
}

interface SwipePointerState extends SwipeGestureState {
  pointerId: number;
}

function getDirectionSign(direction: SwipeDirection): -1 | 1 {
  return direction === 'up' || direction === 'left' ? -1 : 1;
}

function getPrimaryDelta(
  state: SwipeGestureState,
  currentX: number,
  currentY: number,
  isVertical: boolean
): number {
  return isVertical ? currentY - state.startY : currentX - state.startX;
}

function getCrossDelta(
  state: SwipeGestureState,
  currentX: number,
  currentY: number,
  isVertical: boolean
): number {
  return isVertical ? currentX - state.startX : currentY - state.startY;
}

function updateDirectionLock(
  state: SwipeGestureState,
  primaryDelta: number,
  crossDelta: number,
  matchesDirection: (offset: number) => boolean
): void {
  if (!state.directionLocked) {
    if (Math.abs(primaryDelta) < POINTER_LOCK_THRESHOLD) {
      return;
    }
    if (Math.abs(primaryDelta) < Math.abs(crossDelta)) {
      return;
    }
    state.directionLocked = true;
  }

  state.directionMatches = matchesDirection(primaryDelta);
}

function getGestureVelocity(
  primaryDelta: number,
  startTime: number,
  endTime: number
): number {
  const elapsedMs = Math.max(1, endTime - startTime);

  return (primaryDelta / elapsedMs) * 1000;
}

export function useSwipeToDismiss(
  options: UseSwipeToDismissOptions
): SwipeToDismissResult {
  const {
    direction,
    onDismiss,
    velocityThreshold = DEFAULT_VELOCITY_THRESHOLD,
    distanceThreshold = DEFAULT_DISTANCE_THRESHOLD,
    disabled = false
  } = options;

  const isDismissingRef = useRef(false);
  const pointerStateRef = useRef<SwipePointerState | null>(null);
  const touchStateRef = useRef<SwipeGestureState | null>(null);

  const isVertical = direction === 'up' || direction === 'down';
  const directionSign = getDirectionSign(direction);
  const dragAxis = isVertical ? 'y' : 'x';

  const getScrollableAncestor = useCallback(
    (target: EventTarget | null, currentTarget: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return null;
      const root =
        currentTarget instanceof HTMLElement
          ? currentTarget
          : target.ownerDocument.body;
      let node: HTMLElement | null = target;

      while (node) {
        const style = window.getComputedStyle(node);
        const overflow = isVertical ? style.overflowY : style.overflowX;
        const canScroll =
          overflow === 'auto' ||
          overflow === 'scroll' ||
          overflow === 'overlay';
        const scrollSize = isVertical ? node.scrollHeight : node.scrollWidth;
        const clientSize = isVertical ? node.clientHeight : node.clientWidth;

        if (canScroll && scrollSize > clientSize) {
          return node;
        }

        if (node === root) {
          break;
        }
        node = node.parentElement;
      }

      return null;
    },
    [isVertical]
  );

  const isAtScrollBoundary = useCallback(
    (node: HTMLElement | null) => {
      if (!node) return true;

      if (isVertical) {
        if (direction === 'down') {
          return node.scrollTop <= SCROLL_EDGE_EPSILON;
        }

        return (
          node.scrollTop + node.clientHeight >=
          node.scrollHeight - SCROLL_EDGE_EPSILON
        );
      }

      if (direction === 'right') {
        return node.scrollLeft <= SCROLL_EDGE_EPSILON;
      }

      return (
        node.scrollLeft + node.clientWidth >=
        node.scrollWidth - SCROLL_EDGE_EPSILON
      );
    },
    [direction, isVertical]
  );

  const getDragConstraints = useCallback(() => {
    if (isVertical) {
      return { top: 0, bottom: 0 };
    }

    return { left: 0, right: 0 };
  }, [isVertical]);

  const getDragElastic = useCallback(() => {
    if (isVertical) {
      return direction === 'down'
        ? { top: 0, bottom: 0.6 }
        : { top: 0.6, bottom: 0 };
    }

    return direction === 'right'
      ? { left: 0, right: 0.6 }
      : { left: 0.6, right: 0 };
  }, [direction, isVertical]);

  const shouldDismiss = useCallback(
    (offset: number, velocity: number) => {
      return (
        directionSign * velocity > velocityThreshold ||
        directionSign * offset > distanceThreshold
      );
    },
    [directionSign, distanceThreshold, velocityThreshold]
  );

  const matchesDirection = useCallback(
    (offset: number) => {
      return directionSign * offset > 0;
    },
    [directionSign]
  );

  const handleDismiss = useCallback(() => {
    if (disabled || isDismissingRef.current) return;
    isDismissingRef.current = true;
    onDismiss();
    setTimeout(() => {
      isDismissingRef.current = false;
    }, 300);
  }, [disabled, onDismiss]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (disabled || isDismissingRef.current) return;

      const velocity = isVertical ? info.velocity.y : info.velocity.x;
      const offset = isVertical ? info.offset.y : info.offset.x;

      if (shouldDismiss(offset, velocity)) {
        handleDismiss();
      }
    },
    [disabled, handleDismiss, isVertical, shouldDismiss]
  );

  const handlePointerDownCapture = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (disabled || event.pointerType !== 'touch') return;
      if (!event.isPrimary) return;
      pointerStateRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: event.timeStamp,
        directionLocked: false,
        directionMatches: false,
        scrollContainer: getScrollableAncestor(
          event.target,
          event.currentTarget
        )
      };
    },
    [disabled, getScrollableAncestor]
  );

  const handlePointerMoveCapture = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const state = pointerStateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;

      const primaryDelta = getPrimaryDelta(
        state,
        event.clientX,
        event.clientY,
        isVertical
      );
      const crossDelta = getCrossDelta(
        state,
        event.clientX,
        event.clientY,
        isVertical
      );

      updateDirectionLock(state, primaryDelta, crossDelta, matchesDirection);
    },
    [isVertical, matchesDirection]
  );

  const handlePointerUpCapture = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const state = pointerStateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      pointerStateRef.current = null;

      if (!state.directionLocked || !state.directionMatches) return;

      const primaryDelta = getPrimaryDelta(
        state,
        event.clientX,
        event.clientY,
        isVertical
      );
      const velocity = getGestureVelocity(
        primaryDelta,
        state.startTime,
        event.timeStamp
      );

      if (!isAtScrollBoundary(state.scrollContainer)) return;

      if (shouldDismiss(primaryDelta, velocity)) {
        handleDismiss();
      }
    },
    [handleDismiss, isAtScrollBoundary, isVertical, shouldDismiss]
  );

  const handlePointerCancelCapture = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const state = pointerStateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      pointerStateRef.current = null;
    },
    []
  );

  const handleTouchStartCapture = useCallback(
    (event: ReactTouchEvent<HTMLElement>) => {
      if (disabled) return;
      if (event.touches.length !== 1) {
        touchStateRef.current = null;

        return;
      }
      const touch = event.touches[0];
      touchStateRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startTime: event.timeStamp,
        directionLocked: false,
        directionMatches: false,
        scrollContainer: getScrollableAncestor(
          event.target,
          event.currentTarget
        )
      };
    },
    [disabled, getScrollableAncestor]
  );

  const handleTouchMoveCapture = useCallback(
    (event: ReactTouchEvent<HTMLElement>) => {
      const state = touchStateRef.current;
      if (!state) return;
      if (event.touches.length !== 1) return;

      const touch = event.touches[0];
      const primaryDelta = getPrimaryDelta(
        state,
        touch.clientX,
        touch.clientY,
        isVertical
      );
      const crossDelta = getCrossDelta(
        state,
        touch.clientX,
        touch.clientY,
        isVertical
      );

      updateDirectionLock(state, primaryDelta, crossDelta, matchesDirection);
    },
    [isVertical, matchesDirection]
  );

  const handleTouchEndCapture = useCallback(
    (event: ReactTouchEvent<HTMLElement>) => {
      const state = touchStateRef.current;
      if (!state) return;
      touchStateRef.current = null;

      if (!state.directionLocked || !state.directionMatches) return;

      const touch = event.changedTouches[0];
      if (!touch) return;

      const primaryDelta = getPrimaryDelta(
        state,
        touch.clientX,
        touch.clientY,
        isVertical
      );
      const velocity = getGestureVelocity(
        primaryDelta,
        state.startTime,
        event.timeStamp
      );

      if (!isAtScrollBoundary(state.scrollContainer)) return;

      if (shouldDismiss(primaryDelta, velocity)) {
        handleDismiss();
      }
    },
    [handleDismiss, isAtScrollBoundary, isVertical, shouldDismiss]
  );

  const handleTouchCancelCapture = useCallback(() => {
    touchStateRef.current = null;
  }, []);

  const dragProps = {
    drag: dragAxis as 'x' | 'y',
    dragConstraints: getDragConstraints(),
    dragElastic: getDragElastic(),
    onDragEnd: handleDragEnd,
    onPointerDownCapture: handlePointerDownCapture,
    onPointerMoveCapture: handlePointerMoveCapture,
    onPointerUpCapture: handlePointerUpCapture,
    onPointerCancelCapture: handlePointerCancelCapture,
    onTouchStartCapture: handleTouchStartCapture,
    onTouchMoveCapture: handleTouchMoveCapture,
    onTouchEndCapture: handleTouchEndCapture,
    onTouchCancelCapture: handleTouchCancelCapture
  };

  return {
    dragProps,
    handleDragEnd
  };
}

interface DragHandleProps {
  className?: string;
}

export function DragHandle(props: DragHandleProps) {
  return (
    <div className={props.className}>
      <div className="mx-auto w-10 h-1 rounded-full bg-border-dark" />
    </div>
  );
}
