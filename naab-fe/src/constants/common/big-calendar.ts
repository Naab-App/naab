import type { VisibleHours, WorkingHours } from '@/@types/common/big-calendar';

export const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 0, to: 24 },
  1: { from: 0, to: 24 },
  2: { from: 0, to: 24 },
  3: { from: 0, to: 24 },
  4: { from: 0, to: 24 },
  5: { from: 0, to: 24 },
  6: { from: 0, to: 24 }
};

export const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

export const DEFAULT_PIXELS_PER_HOUR = 200;
export const PIXELS_PER_HOUR = DEFAULT_PIXELS_PER_HOUR;
export const MINUTES_PER_SNAP = 5;
export const SLOTS_PER_HOUR = 60 / MINUTES_PER_SNAP;
export const TIME_SLOT_MINUTES = Array.from(
  { length: SLOTS_PER_HOUR },
  (_, i) => i * MINUTES_PER_SNAP
);
export const CLICK_SLOT_MINUTES = [0, 15, 30, 45];
export const CLICK_SLOTS_PER_HOUR = 4;
export const EVENT_WINDOW_OVERSCAN_MINUTES = 120;
