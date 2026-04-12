import type { Permission } from '@/@types/generated/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';
import { PERMISSIONS } from '@/constants/core/permissions';

export type Route = FileRouteTypes['fullPaths'];

export type RouteType = 'guest' | 'public' | 'setup' | 'protected' | 'superAdmin';

export interface RouteConfig {
  type: RouteType;
  permission?: Permission;
  anyOf?: Permission[];
}

export const ROUTE_CONFIG: Record<Route, RouteConfig> = {
  '/': { type: 'protected' },
  '/allergies': { type: 'protected', permission: PERMISSIONS.ALLERGIES_READ },
  '/branches': { type: 'protected', permission: PERMISSIONS.BRANCHES_READ },
  '/clinic': { type: 'protected', permission: PERMISSIONS.TREASURY_READ },
  '/dashboard': { type: 'protected' },
  '/families': { type: 'protected', permission: PERMISSIONS.FAMILIES_READ },
  '/patients': { type: 'protected', permission: PERMISSIONS.PATIENTS_READ },
  '/medicines': { type: 'protected', permission: PERMISSIONS.MEDICINES_READ },
  '/prescriptions': { type: 'protected' },
  '/profile': { type: 'protected' },
  '/reports': {
    type: 'protected',
    anyOf: [
      PERMISSIONS.PAYMENTS_READ,
      PERMISSIONS.INVOICES_READ,
      PERMISSIONS.EXPENSES_READ
    ]
  },
  '/reservations': {
    type: 'protected',
    permission: PERMISSIONS.OTHER_VISITS_READ
  },
  '/sales': { type: 'protected', permission: PERMISSIONS.INVOICES_READ },
  '/schedule': {
    type: 'protected',
    anyOf: [PERMISSIONS.MY_VISITS_READ, PERMISSIONS.OTHER_VISITS_READ]
  },
  '/settings': { type: 'protected' },
  '/staff': { type: 'protected', permission: PERMISSIONS.STAFF_READ },
  '/stock': { type: 'protected', permission: PERMISSIONS.STOCK_READ },
  '/treasury': { type: 'protected', permission: PERMISSIONS.TREASURY_READ },
  '/treatments': {
    type: 'protected',
    anyOf: [PERMISSIONS.MY_VISITS_READ, PERMISSIONS.OTHER_VISITS_READ]
  },
  '/create-clinic': { type: 'setup' },
  '/forgot-password': { type: 'guest' },
  '/oauth-callback': { type: 'guest' },
  '/select-clinic': { type: 'setup' },
  '/set-new-password': { type: 'guest' },
  '/sign-in': { type: 'guest' },
  '/sign-up': { type: 'guest' },
  '/verify-email': { type: 'guest' },
  '/verify-otp': { type: 'guest' },
  '/waitlist': { type: 'public' },
  '/iamadmin': { type: 'public' },
  '/session-replay/$sessionReplayId': { type: 'public' },
  '/patients/$patientId': {
    type: 'protected',
    permission: PERMISSIONS.PATIENTS_READ
  },
  '/staff/$memberId': { type: 'protected', permission: PERMISSIONS.STAFF_READ },
  '/stock/new': { type: 'protected', permission: PERMISSIONS.STOCK_CREATE },
  '/accept-invitation/$invitationId': { type: 'setup' },
  '/stock/$stockId/edit': {
    type: 'protected',
    permission: PERMISSIONS.STOCK_UPDATE
  }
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

export function getRoutePermission(path: string): Permission | undefined {
  return getRouteConfig(path).permission;
}

export function getRouteAnyPermissions(path: string): Permission[] | undefined {
  return getRouteConfig(path).anyOf;
}
