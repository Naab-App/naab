export const STALE_TIME = {
  DEFAULT: 1000 * 60 * 5,
  SHORT: 1000 * 60 * 1,
  LONG: 1000 * 60 * 15,
  HEALTH: 1000 * 30,
  STATIC: 1000 * 60 * 30
} as const;

export const GC_TIME = {
  DEFAULT: 1000 * 60 * 30,
  SHORT: 1000 * 60 * 5,
  LONG: 1000 * 60 * 60
} as const;

export const PATIENTS_QUERY_STALE_TIME = 1000 * 60 * 60;
export const PATIENTS_QUERY_GC_TIME = 1000 * 60 * 60 * 2;
