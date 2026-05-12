import type { Permission } from '@/@types/generated/permissions';
import {
  type PermissionString,
  PERMISSIONS as SHARED_PERMISSIONS
} from '@naab/shared/rbac';

export type { Permission };
export type SharedPermission = PermissionString;

export const PERMISSIONS = {
  ...SHARED_PERMISSIONS,

  TREATMENT_PLANS_CREATE: 'treatment_plans:create',
  TREATMENT_PLANS_READ: 'treatment_plans:read',
  TREATMENT_PLANS_UPDATE: 'treatment_plans:update',
  TREATMENT_PLANS_DELETE: 'treatment_plans:delete',

  VISITS_TREATMENT_PLANS_READ: 'visits_treatment_plans:read',
  VISITS_TREATMENT_PLANS_READ_ALL: 'visits_treatment_plans:read_all',
  VISITS_TREATMENT_PLANS_CREATE_UPDATE_SELF:
    'visits_treatment_plans:create_update_self',
  VISITS_TREATMENT_PLANS_CREATE_UPDATE_OTHERS:
    'visits_treatment_plans:create_update_others',

  INVOICES_CREATE: 'invoices:create',
  INVOICES_READ: 'invoices:read',
  INVOICES_READ_ALL: 'invoices:read_all',
  INVOICES_UPDATE: 'invoices:update',
  INVOICES_DELETE: 'invoices:delete',
  INVOICES_ISSUE: 'invoices:issue',
  INVOICES_CANCEL: 'invoices:cancel',
  INVOICES_REFUND: 'invoices:refund',

  PAYMENTS_DELETE: 'payments:delete',

  PRESCRIPTIONS_READ: SHARED_PERMISSIONS.MY_PRESCRIPTIONS_READ,
  PRESCRIPTIONS_CREATE: SHARED_PERMISSIONS.MY_PRESCRIPTIONS_CREATE,
  PRESCRIPTIONS_UPDATE: SHARED_PERMISSIONS.MY_PRESCRIPTIONS_UPDATE,

  REPORTS_READ: SHARED_PERMISSIONS.EXPORTS_READ,
  REPORTS_CREATE: SHARED_PERMISSIONS.EXPORTS_CREATE,

  STAFF_CREATE: SHARED_PERMISSIONS.STAFF_INVITE,
  STAFF_UPDATE: 'staff:update'
} as const satisfies Record<string, Permission>;
