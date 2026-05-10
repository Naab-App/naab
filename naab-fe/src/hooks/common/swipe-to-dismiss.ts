import { useMemo } from 'react';
import type { HTMLMotionProps, PanInfo } from 'motion/react';

type SwipeDirection = 'down' | 'up' | 'start' | 'end';

interface UseSwipeToDismissProps {
  direction: SwipeDirection;
  onDismiss: () => void;
  disabled?: boolean;
  threshold?: number;
  velocityThreshold?: number;
}

type SwipeToDismissDragProps = Pick<
  HTMLMotionProps<'div'>,
  'drag' | 'dragConstraints' | 'dragElastic' | 'onDragEnd'
>;

const DEFAULT_THRESHOLD_PX = 80;
const DEFAULT_VELOCITY_THRESHOLD_PX = 600;

function getSwipeValue(direction: SwipeDirection, info: PanInfo) {
  if (direction === 'down') return info.offset.y;
  if (direction === 'up') return -info.offset.y;
  if (direction === 'end') return info.offset.x;

  return -info.offset.x;
}

function getSwipeVelocity(direction: SwipeDirection, info: PanInfo) {
  if (direction === 'down') return info.velocity.y;
  if (direction === 'up') return -info.velocity.y;
  if (direction === 'end') return info.velocity.x;

  return -info.velocity.x;
}

export function useSwipeToDismiss(props: UseSwipeToDismissProps) {
  const dragProps = useMemo<SwipeToDismissDragProps>(() => {
    if (props.disabled) return {};

    const threshold = props.threshold ?? DEFAULT_THRESHOLD_PX;
    const velocityThreshold =
      props.velocityThreshold ?? DEFAULT_VELOCITY_THRESHOLD_PX;
    const axis =
      props.direction === 'down' || props.direction === 'up' ? 'y' : 'x';

    return {
      drag: axis,
      dragConstraints: { top: 0, right: 0, bottom: 0, left: 0 },
      dragElastic: 0.25,
      onDragEnd: (_event, info) => {
        const swipeValue = getSwipeValue(props.direction, info);
        const swipeVelocity = getSwipeVelocity(props.direction, info);

        if (swipeValue > threshold || swipeVelocity > velocityThreshold) {
          props.onDismiss();
        }
      }
    };
  }, [
    props.direction,
    props.disabled,
    props.onDismiss,
    props.threshold,
    props.velocityThreshold
  ]);

  return { dragProps };
}
