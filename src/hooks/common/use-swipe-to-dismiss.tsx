import { useCallback, useRef } from 'react';

import type { PanInfo } from 'framer-motion';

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
    dragConstraints: { top?: number; bottom?: number; left?: number; right?: number };
    dragElastic: { top?: number; bottom?: number; left?: number; right?: number };
    onDragEnd: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
  };
  handleDragEnd: (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => void;
}

const DEFAULT_VELOCITY_THRESHOLD = 300;
const DEFAULT_DISTANCE_THRESHOLD = 80;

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

  const isVertical = direction === 'up' || direction === 'down';
  const dragAxis = isVertical ? 'y' : 'x';

  const getDragConstraints = useCallback(() => {
    if (isVertical) {
      return direction === 'down'
        ? { top: 0, bottom: 0 }
        : { top: 0, bottom: 0 };
    }
    return direction === 'right'
      ? { left: 0, right: 0 }
      : { left: 0, right: 0 };
  }, [direction, isVertical]);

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

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (disabled || isDismissingRef.current) return;

      const velocity = isVertical ? info.velocity.y : info.velocity.x;
      const offset = isVertical ? info.offset.y : info.offset.x;

      let shouldDismiss = false;

      switch (direction) {
        case 'down':
          shouldDismiss =
            velocity > velocityThreshold || offset > distanceThreshold;
          break;
        case 'up':
          shouldDismiss =
            velocity < -velocityThreshold || offset < -distanceThreshold;
          break;
        case 'right':
          shouldDismiss =
            velocity > velocityThreshold || offset > distanceThreshold;
          break;
        case 'left':
          shouldDismiss =
            velocity < -velocityThreshold || offset < -distanceThreshold;
          break;
      }

      if (shouldDismiss) {
        isDismissingRef.current = true;
        onDismiss();
        setTimeout(() => {
          isDismissingRef.current = false;
        }, 300);
      }
    },
    [direction, disabled, distanceThreshold, isVertical, onDismiss, velocityThreshold]
  );

  const dragProps = {
    drag: dragAxis as 'x' | 'y',
    dragConstraints: getDragConstraints(),
    dragElastic: getDragElastic(),
    onDragEnd: handleDragEnd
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
