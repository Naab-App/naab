import { getRouteType } from '@/constants/core/route-config';


export function isAuthBootstrapRoute(pathname: string): boolean {
  const t = getRouteType(pathname);

  return t === 'guest' || t === 'setup';
}


export function isAuthGuestBootstrapRoute(pathname: string): boolean {
  return getRouteType(pathname) === 'guest';
}
