/** Mirrors `naab-be/convex/model/warmup/paths.ts` APP_WARMUP_PATHS. */
export const APP_WARMUP_PATHS = [
  '/',
  '/dashboard',
  '/patients',
  '/reservations',
  '/sales',
  '/stock',
  '/stock/new',
  '/families',
  '/branches',
  '/schedule',
  '/staff',
  '/clinic',
  '/treasury',
  '/reports',
  '/treatments',
  '/medicines',
  '/allergies',
  '/settings',
  '/profile'
] as const;

export type AppWarmupPath = (typeof APP_WARMUP_PATHS)[number];

const APP_WARMUP_PATH_SET = new Set<string>(APP_WARMUP_PATHS);

export function normalizeAppWarmupPath(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, '');

  return normalized.length > 0 ? normalized : '/';
}

export function isAppWarmupPath(path: string): path is AppWarmupPath {
  return APP_WARMUP_PATH_SET.has(path);
}
