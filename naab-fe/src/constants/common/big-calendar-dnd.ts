export const DRAG_OVERLAY_Z_INDEX = 19;
export const MIN_BADGE_HEIGHT_PX = 22;

/** Matches `TouchSensor` activation delay in `big-calendar.tsx`. */
export const CALENDAR_TOUCH_DRAG_ACTIVATION_DELAY_MS = 200;

/** Finger movement allowed before touch-hold drag is cancelled (matches sensor tolerance). */
export const CALENDAR_TOUCH_DRAG_HOLD_TOLERANCE_PX = 10;

/** Subtle tilt while the user is touch-holding before / during event drag on mobile. */
export const CALENDAR_TOUCH_HOLD_ROTATE_DEG = 2.5;

/** Start tilt slightly before drag activates so the hold feels responsive. */
export const CALENDAR_TOUCH_HOLD_FEEDBACK_LEAD_MS = 80;

export const CALENDAR_TOUCH_HOLD_MOTION_TRANSITION = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 26
};
