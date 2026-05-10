export const STALE_TIME = {
  DEFAULT: 1000 * 60 * 5,
  SHORT: 1000 * 60 * 1,
  LONG: 1000 * 60 * 15,
  HEALTH: 1000 * 30,
  STATIC: 1000 * 60 * 30
} as const;

export const GC_TIME = {
  DEFAULT: Infinity,
  SHORT: 1000 * 2,
  LONG: 1000 * 30
} as const;
