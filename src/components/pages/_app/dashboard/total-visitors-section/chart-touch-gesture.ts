export type TouchTooltipGestureState = 'idle' | 'tooltipLocked' | 'scrolling';

export interface TouchPoint {
  x: number;
  y: number;
}

interface TouchTooltipGestureOptions {
  lockOnPress?: boolean;
}

export const TOUCH_TOOLTIP_GESTURE_THRESHOLD = 12;
const SEMI_HORIZONTAL_LOCK_RATIO = 0.75;

export function getNextTouchTooltipGestureState(
  currentState: TouchTooltipGestureState,
  start: TouchPoint,
  current: TouchPoint,
  options: TouchTooltipGestureOptions = {}
): TouchTooltipGestureState {
  if (currentState !== 'idle') {
    return currentState;
  }

  if (options.lockOnPress) {
    return 'tooltipLocked';
  }

  const deltaX = Math.abs(current.x - start.x);
  const deltaY = Math.abs(current.y - start.y);
  const largestDelta = Math.max(deltaX, deltaY);

  if (largestDelta < TOUCH_TOOLTIP_GESTURE_THRESHOLD) {
    return 'idle';
  }

  return deltaX >= deltaY * SEMI_HORIZONTAL_LOCK_RATIO
    ? 'tooltipLocked'
    : 'scrolling';
}
