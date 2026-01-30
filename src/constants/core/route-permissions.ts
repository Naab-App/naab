export const PERMISSIONS = {
  PATIENTS_CREATE: 'patients:create',
  PATIENTS_READ: 'patients:read',
  PATIENTS_UPDATE: 'patients:update',
  PATIENTS_DELETE: 'patients:delete',

  DENTISTS_CREATE: 'dentists:create',
  DENTISTS_READ: 'dentists:read',
  DENTISTS_UPDATE: 'dentists:update',
  DENTISTS_DELETE: 'dentists:delete',

  BRANCHES_CREATE: 'branches:create',
  BRANCHES_READ: 'branches:read',
  BRANCHES_UPDATE: 'branches:update',
  BRANCHES_DELETE: 'branches:delete',

  APPOINTMENTS_CREATE: 'appointments:create',
  APPOINTMENTS_READ: 'appointments:read',
  APPOINTMENTS_UPDATE: 'appointments:update',
  APPOINTMENTS_DELETE: 'appointments:delete',

  TREATMENT_PLANS_CREATE: 'treatment_plans:create',
  TREATMENT_PLANS_READ: 'treatment_plans:read',
  TREATMENT_PLANS_UPDATE: 'treatment_plans:update',
  TREATMENT_PLANS_DELETE: 'treatment_plans:delete',

  INVOICES_CREATE: 'invoices:create',
  INVOICES_READ: 'invoices:read',
  INVOICES_UPDATE: 'invoices:update',
  INVOICES_DELETE: 'invoices:delete',
  INVOICES_ISSUE: 'invoices:issue',
  INVOICES_CANCEL: 'invoices:cancel',

  PAYMENTS_CREATE: 'payments:create',
  PAYMENTS_READ: 'payments:read',
  PAYMENTS_DELETE: 'payments:delete',

  UPLOADS_CREATE: 'uploads:create',
  UPLOADS_READ: 'uploads:read',
  UPLOADS_DELETE: 'uploads:delete',

  SUBSCRIPTION_READ: 'subscription:read',
  SUBSCRIPTION_MANAGE: 'subscription:manage',

  ROLES_CREATE: 'roles:create',
  ROLES_READ: 'roles:read',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',

  NOTIFICATIONS_READ: 'notifications:read',
  NOTIFICATIONS_UPDATE: 'notifications:update',

  STAFF_READ: 'staff:read',

  TREASURY_READ: 'treasury:read',

  STOCK_CREATE: 'stock:create',
  STOCK_READ: 'stock:read',
  STOCK_UPDATE: 'stock:update',
  STOCK_DELETE: 'stock:delete'
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROUTE_PERMISSIONS: Record<string, Permission | null> = {
  '/dashboard': null,
  '/patients': PERMISSIONS.PATIENTS_READ,
  '/patients/$patientId': PERMISSIONS.PATIENTS_READ,
  '/dentists': PERMISSIONS.DENTISTS_READ,
  '/staff': PERMISSIONS.STAFF_READ,
  '/branches': PERMISSIONS.BRANCHES_READ,
  '/reservations': PERMISSIONS.APPOINTMENTS_READ,
  '/appointments': PERMISSIONS.APPOINTMENTS_READ,
  '/treatment-plan/$patientId/$treatmentPlanId':
    PERMISSIONS.TREATMENT_PLANS_READ,
  '/sales': PERMISSIONS.INVOICES_READ,
  '/clinic': PERMISSIONS.TREASURY_READ,
  '/treasury': PERMISSIONS.TREASURY_READ,
  '/stock': PERMISSIONS.STOCK_READ,
  '/stock/new': PERMISSIONS.STOCK_CREATE,
  '/stock/$stockId/edit': PERMISSIONS.STOCK_UPDATE,
  '/settings': null
} as const;

export function getRoutePermission(href: string): Permission | null {
  return ROUTE_PERMISSIONS[href] ?? null;
}
