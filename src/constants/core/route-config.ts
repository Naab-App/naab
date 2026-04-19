import type { FileRouteTypes } from '@/routeTree.gen';

export type Route = FileRouteTypes['fullPaths'];

export type RouteType = 'guest' | 'public' | 'setup' | 'protected' | 'superAdmin';

export interface RouteConfig {
  type: RouteType;
}

export const ROUTE_CONFIG: Record<Route, RouteConfig> = {
  '/': { type: 'protected' },
  '/allergies': { type: 'protected' },
  '/branches': { type: 'protected' },
  '/clinic': { type: 'protected' },
  '/dashboard': { type: 'protected' },
  '/families': { type: 'protected' },
  '/patients': { type: 'protected' },
  '/medicines': { type: 'protected' },
  '/prescriptions': { type: 'protected' },
  '/profile': { type: 'protected' },
  '/reports': { type: 'protected' },
  '/reservations': { type: 'protected' },
  '/sales': { type: 'protected' },
  '/schedule': { type: 'protected' },
  '/settings': { type: 'protected' },
  '/staff': { type: 'protected' },
  '/stock': { type: 'protected' },
  '/treasury': { type: 'protected' },
  '/treatments': { type: 'protected' },
  '/create-clinic': { type: 'setup' },
  '/forgot-password': { type: 'guest' },
  '/oauth-callback': { type: 'guest' },
  '/select-clinic': { type: 'setup' },
  '/set-new-password': { type: 'guest' },
  '/sign-in': { type: 'guest' },
  '/sign-up': { type: 'guest' },
  '/setup-status': { type: 'setup' },
  '/verify-email': { type: 'guest' },
  '/verify-otp': { type: 'guest' },
  '/waitlist': { type: 'public' },
  '/iamadmin': { type: 'public' },
  '/session-replay/$sessionReplayId': { type: 'public' },
  '/patients/$patientId': { type: 'protected' },
  '/staff/$memberId': { type: 'protected' },
  '/stock/new': { type: 'protected' },
  '/stock/$stockId/edit': { type: 'protected' }
};

function matchPatternToPathname(pattern: string, pathname: string): boolean {
  const patternParts = pattern.split('/');
  const pathParts = pathname.split('/');
  if (patternParts.length !== pathParts.length) return false;
  for (let i = 0; i < patternParts.length; i++) {
    const seg = patternParts[i];
    if (seg?.startsWith('$')) continue;
    if (seg !== pathParts[i]) return false;
  }

  return true;
}

export function getRouteConfig(path: string): RouteConfig {
  if (path in ROUTE_CONFIG) {
    return ROUTE_CONFIG[path as Route];
  }

  for (const pattern of Object.keys(ROUTE_CONFIG)) {
    if (pattern.includes('$') && matchPatternToPathname(pattern, path)) {
      return ROUTE_CONFIG[pattern as Route];
    }
  }

  return { type: 'protected' };
}

export function getRouteConfigForPathname(pathname: string): RouteConfig {
  return getRouteConfig(pathname);
}

export function getRouteType(path: string): RouteType {
  return getRouteConfig(path).type;
}
