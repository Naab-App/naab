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

export const AUTH_WARMUP_PATHS = ['/select-clinic'] as const;

export const ADMIN_WARMUP_PATHS = ['/users'] as const;

export type AppWarmupPath = (typeof APP_WARMUP_PATHS)[number];
export type AuthWarmupPath = (typeof AUTH_WARMUP_PATHS)[number];
export type AdminWarmupPath = (typeof ADMIN_WARMUP_PATHS)[number];

const APP_WARMUP_PATH_SET = new Set<string>(APP_WARMUP_PATHS);
const AUTH_WARMUP_PATH_SET = new Set<string>(AUTH_WARMUP_PATHS);
const ADMIN_WARMUP_PATH_SET = new Set<string>(ADMIN_WARMUP_PATHS);

export function normalizeWarmupPathname(pathname: string): string {
  const normalized = pathname.replace(/\/+$/, '');

  return normalized.length > 0 ? normalized : '/';
}

export function isAppWarmupPath(path: string): path is AppWarmupPath {
  return APP_WARMUP_PATH_SET.has(path);
}

export function isAuthWarmupPath(path: string): path is AuthWarmupPath {
  return AUTH_WARMUP_PATH_SET.has(path);
}

export function isAdminWarmupPath(path: string): path is AdminWarmupPath {
  return ADMIN_WARMUP_PATH_SET.has(path);
}

/** Saved-filter feature keys used by table pages and server advanced filters. */
export const WARMUP_PATH_SAVED_FILTER_FEATURE: Partial<
  Record<AppWarmupPath, string>
> = {
  '/patients': 'patients',
  '/families': 'families',
  '/branches': 'branches',
  '/stock': 'stock',
  '/staff': 'staff',
  '/reports': 'reports',
  '/treatments': 'treatments',
  '/medicines': 'medicines',
  '/allergies': 'allergies',
  '/sales': 'sales'
};

export const ADMIN_WARMUP_PATH_SAVED_FILTER_FEATURE: Partial<
  Record<AdminWarmupPath, string>
> = {
  '/users': 'admin-users'
};
