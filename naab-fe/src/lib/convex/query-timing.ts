export const STALE_TIME = {
  DEFAULT: 1000 * 60 * 5,
  SHORT: 1000 * 60 * 1,
  LONG: 1000 * 60 * 15,
  HEALTH: 1000 * 30,
  STATIC: 1000 * 60 * 30
} as const;

export const CONVEX_INACTIVE_SUBSCRIPTION_PRUNE_MS = 1000 * 30;

export const GC_TIME = {
  DEFAULT: 1000 * 60 * 60 * 24 * 7,
  SHORT: 1000 * 2,
  LONG: 1000 * 30
} as const;
