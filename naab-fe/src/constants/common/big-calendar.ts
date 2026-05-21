import type { VisibleHours, WorkingHours } from '@/@types/common/big-calendar';

const FULL_DAY: VisibleHours = { from: 0, to: 24 };

export const DEFAULT_WORKING_HOURS: WorkingHours = Object.fromEntries(
  Array.from({ length: 7 }, (_, day) => [day, { ...FULL_DAY }])
) as WorkingHours;

export const DEFAULT_VISIBLE_HOURS: VisibleHours = FULL_DAY;

export const DEFAULT_PIXELS_PER_HOUR = 200;
export const PIXELS_PER_HOUR = DEFAULT_PIXELS_PER_HOUR;
export const MINUTES_PER_SNAP = 5;
export const CLICK_SLOT_MINUTES = [0, 15, 30, 45];
export const CLICK_SLOTS_PER_HOUR = CLICK_SLOT_MINUTES.length;
export const EVENT_WINDOW_OVERSCAN_MINUTES = 120;
