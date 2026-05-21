import type { PermissionRequirement } from '@/@types/common/permissions';
import type {
  Route,
  RouteConfig,
  RouteType
} from '@/@types/core/constants/route-config';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import type { Permission } from '@/constants/core/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';
import { normalizePathname } from '@/utils/core/pathname';

export type {
  Route,
  RouteConfig,
  RouteType
} from '@/@types/core/constants/route-config';

const protectedRoute: RouteConfig = { type: 'protected' };
const guestRoute: RouteConfig = { type: 'guest' };
const setupRoute: RouteConfig = { type: 'setup' };
const publicRoute: RouteConfig = { type: 'public' };
const superAdminRoute: RouteConfig = { type: 'superAdmin' };

const read = (permission: Permission): RouteConfig => ({
  type: 'protected',
  permission: { permission }
});

const protectedWith = (
  permission: PermissionRequirement,
  permissionRedirectTo?: Route
): RouteConfig => ({
  type: 'protected',
  permission,
  ...(permissionRedirectTo ? { permissionRedirectTo } : {})
});

const familiesRoute = read(PERMISSIONS.FAMILIES_READ);
const patientsRoute = read(PERMISSIONS.PATIENTS_READ);
const visitsViewRoute = protectedWith(VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT);

const ROUTE_CONFIG = {
  '/': protectedRoute,
  '/allergies': read(PERMISSIONS.ALLERGIES_READ),
  '/branches': read(PERMISSIONS.BRANCHES_READ),
  '/clinic': read(PERMISSIONS.CLINIC_READ),
  '/dashboard': protectedRoute,
  '/families': familiesRoute,
  '/families/$familyId': familiesRoute,
  '/patients': patientsRoute,
  '/medicines': read(PERMISSIONS.MEDICINES_READ),
  '/profile': protectedRoute,
  '/reports': read(PERMISSIONS.REPORTS_READ),
  '/reservations': visitsViewRoute,
  '/sales': protectedWith(INVOICES_VIEW_REQUIREMENT),
  '/schedule': visitsViewRoute,
  '/settings': protectedRoute,
  '/staff': read(PERMISSIONS.STAFF_READ),
  '/stock': read(PERMISSIONS.STOCK_READ),
  '/treasury': protectedRoute,
  '/treatments': read(PERMISSIONS.TREATMENTS_READ),
  '/users': superAdminRoute,
  '/create-clinic': setupRoute,
  '/forgot-password': guestRoute,
  '/oauth-callback': guestRoute,
  '/select-clinic': setupRoute,
  '/set-new-password': guestRoute,
  '/sign-in': guestRoute,
  '/sign-up': guestRoute,
  '/verify-email': guestRoute,
  '/verify-otp': guestRoute,
  '/session-replay/$sessionReplayId': publicRoute,
  '/patients/$patientId': patientsRoute,
  '/staff/$memberId': protectedWith({
    allOf: [PERMISSIONS.STAFF_READ, PERMISSIONS.ROLES_UPDATE]
  }),
  '/stock/new': protectedWith(
    { allOf: [PERMISSIONS.STOCK_READ, PERMISSIONS.STOCK_CREATE] },
    '/stock'
  ),
  '/stock/$stockId/edit': protectedWith({
    allOf: [PERMISSIONS.STOCK_READ, PERMISSIONS.STOCK_UPDATE]
  })
} satisfies Record<Route, RouteConfig>;

function matchPatternToPathname(pattern: string, pathname: string): boolean {
  const patternParts = pattern.split('/');
  const pathParts = pathname.split('/');
  return (
    patternParts.length === pathParts.length &&
    patternParts.every(
      (seg, i) => seg.startsWith('$') || seg === pathParts[i]
    )
  );
}

function getRouteConfig(path: string): RouteConfig {
  const normalizedPath = normalizePathname(path);
  if (normalizedPath in ROUTE_CONFIG) {
    return ROUTE_CONFIG[normalizedPath as Route];
  }

  const match = Object.keys(ROUTE_CONFIG).find(
    (pattern) =>
      pattern.includes('$') && matchPatternToPathname(pattern, normalizedPath)
  );
  return match ? ROUTE_CONFIG[match as Route] : protectedRoute;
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
