import type { Permission } from '@/@types/generated/permissions';

export type { Permission };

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
  APPOINTMENTS_CREATE: 'appointments:create',
  APPOINTMENTS_READ: 'appointments:read',
  APPOINTMENTS_UPDATE: 'appointments:update',
  TREATMENT_PLANS_CREATE: 'treatment_plans:create',
  TREATMENT_PLANS_UPDATE: 'treatment_plans:update',
  TREATMENT_PLANS_DELETE: 'treatment_plans:delete',
  INVOICES_READ: 'invoices:read',
  INVOICES_CANCEL: 'invoices:cancel',
  PAYMENTS_DELETE: 'payments:delete',
  UPLOADS_CREATE: 'uploads:create',
  UPLOADS_READ: 'uploads:read',
  UPLOADS_DELETE: 'uploads:delete',
  STAFF_READ: 'staff:read',
  ROLES_CREATE: 'roles:create',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',
  STOCK_CREATE: 'stock:create',
  STOCK_READ: 'stock:read',
  STOCK_UPDATE: 'stock:update',
  TREASURY_READ: 'treasury:read'
} as const satisfies Record<string, Permission>;
