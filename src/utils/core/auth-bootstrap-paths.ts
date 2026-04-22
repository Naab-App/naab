import { getRouteType } from '@/constants/core/route-config';

/**
 * Auth sub-app paths that use the split layout (guest quick shell vs. setup lazy load).
 * Uses `route-config` so guest vs. setup stays aligned with route typing.
 */
export function isAuthBootstrapRoute(pathname: string): boolean {
  const t = getRouteType(pathname);

  return t === 'guest' || t === 'setup';
}

/**
 * Guest-type routes: lightweight shell (no `useAuthLayout` / deferred `QuickActions` chunk).
 */
export function isAuthGuestBootstrapRoute(pathname: string): boolean {
  return getRouteType(pathname) === 'guest';
}
