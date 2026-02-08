import type { Permission } from '@/@types/generated/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';

type Route = FileRouteTypes['fullPaths'];

export type RouteType = 'guest' | 'setup' | 'protected';

interface RouteConfig {
  type: RouteType;
  permission?: Permission;
  anyOf?: Permission[];
}

const ROUTE_CONFIG: Partial<Record<Route, RouteConfig>> = {
  '/': { type: 'guest' },
  '/sign-in': { type: 'guest' },
  '/sign-up': { type: 'guest' },
  '/forgot-password': { type: 'guest' },
  '/set-new-password': { type: 'guest' },

  '/verify-email': { type: 'setup' },
  '/verify-otp': { type: 'setup' },
  '/create-clinic': { type: 'setup' },
  '/select-clinic': { type: 'setup' },
  '/accept-invitation/$invitationId': { type: 'setup' },

  '/dashboard': { type: 'protected' },
  '/settings': { type: 'protected' },
  '/patients': { type: 'protected', permission: 'patients:read' },
  '/patients/$patientId': { type: 'protected', permission: 'patients:read' },
  '/dentists': { type: 'protected', permission: 'dentists:read' },
  '/treatments': { type: 'protected', permission: 'treatment_plans:read' },
  '/staff': { type: 'protected', permission: 'staff:read' },
  '/staff/$memberId': { type: 'protected', permission: 'staff:read' },
  '/branches': { type: 'protected', permission: 'branches:read' },
  '/reservations': { type: 'protected', permission: 'appointments:read' },
  '/appointments': { type: 'protected', permission: 'appointments:read' },
  '/schedule': { type: 'protected', permission: 'appointments:read' },
  '/sales': { type: 'protected', permission: 'invoices:read' },
  '/reports': {
    type: 'protected',
    anyOf: ['payments:read', 'invoices:read']
  },
  '/clinic': { type: 'protected', permission: 'treasury:read' },
  '/treasury': { type: 'protected', permission: 'treasury:read' },
  '/stock': { type: 'protected', permission: 'stock:read' },
  '/stock/new': { type: 'protected', permission: 'stock:create' },
  '/stock/$stockId/edit': { type: 'protected', permission: 'stock:update' },
  '/allergies': { type: 'protected', permission: 'allergies:read' }
};

export function getRouteConfig(path: string): RouteConfig {
  if (path in ROUTE_CONFIG) {
    return ROUTE_CONFIG[path as Route] ?? { type: 'protected' };
  }

  return { type: 'protected' };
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
