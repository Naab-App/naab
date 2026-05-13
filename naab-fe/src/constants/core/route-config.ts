import type {
  Route,
  RouteConfig,
  RouteType
} from '@/@types/core/constants/route-config';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';

export type {
  Route,
  RouteConfig,
  RouteType
} from '@/@types/core/constants/route-config';

export const ROUTE_CONFIG: Record<Route, RouteConfig> = {
  '/': { type: 'protected' },
  '/allergies': {
    type: 'protected',
    permission: { permission: PERMISSIONS.ALLERGIES_READ }
  },
  '/branches': {
    type: 'protected',
    permission: { permission: PERMISSIONS.BRANCHES_READ }
  },
  '/clinic': {
    type: 'protected',
    permission: { permission: PERMISSIONS.CLINIC_READ }
  },
  '/dashboard': { type: 'protected' },
  '/families': {
    type: 'protected',
    permission: { permission: PERMISSIONS.FAMILIES_READ }
  },
  '/families/$familyId': {
    type: 'protected',
    permission: { permission: PERMISSIONS.FAMILIES_READ }
  },
  '/patients': {
    type: 'protected',
    permission: { permission: PERMISSIONS.PATIENTS_READ }
  },
  '/medicines': {
    type: 'protected',
    permission: { permission: PERMISSIONS.MEDICINES_READ }
  },
  '/profile': { type: 'protected' },
  '/reports': {
    type: 'protected',
    permission: { permission: PERMISSIONS.REPORTS_READ }
  },
  '/reservations': {
    type: 'protected',
    permission: VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT
  },
  '/sales': {
    type: 'protected',
    permission: INVOICES_VIEW_REQUIREMENT
  },
  '/schedule': {
    type: 'protected',
    permission: VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT
  },
  '/settings': { type: 'protected' },
  '/staff': {
    type: 'protected',
    permission: { permission: PERMISSIONS.STAFF_READ }
  },
  '/stock': {
    type: 'protected',
    permission: { permission: PERMISSIONS.STOCK_READ }
  },
  '/treasury': { type: 'protected' },
  '/treatments': {
    type: 'protected',
    permission: { permission: PERMISSIONS.TREATMENTS_READ }
  },
  '/users': { type: 'superAdmin' },
  '/create-clinic': { type: 'setup' },
  '/forgot-password': { type: 'guest' },
  '/oauth-callback': { type: 'guest' },
  '/select-clinic': { type: 'setup' },
  '/set-new-password': { type: 'guest' },
  '/sign-in': { type: 'guest' },
  '/sign-up': { type: 'guest' },
  '/verify-email': { type: 'guest' },
  '/verify-otp': { type: 'guest' },
  '/session-replay/$sessionReplayId': { type: 'public' },
  '/patients/$patientId': {
    type: 'protected',
    permission: { permission: PERMISSIONS.PATIENTS_READ }
  },
  '/staff/$memberId': {
    type: 'protected',
    permission: { allOf: [PERMISSIONS.STAFF_READ, PERMISSIONS.ROLES_UPDATE] }
  },
  '/stock/new': {
    type: 'protected',
    permission: { allOf: [PERMISSIONS.STOCK_READ, PERMISSIONS.STOCK_CREATE] },
    permissionRedirectTo: '/stock'
  },
  '/stock/$stockId/edit': {
    type: 'protected',
    permission: { allOf: [PERMISSIONS.STOCK_READ, PERMISSIONS.STOCK_UPDATE] }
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

export function getRouteType(path: string): RouteType {
  return getRouteConfig(path).type;
}

export function getRoutePermission(path: string) {
  return getRouteConfig(path).permission;
}

export function getRoutePermissionRedirectPath(path: string) {
  return getRouteConfig(path).permissionRedirectTo;
}
