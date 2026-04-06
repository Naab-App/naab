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
  BRANCHES_DELETE: 'branches:delete',

  MY_VISITS_CREATE: 'my_visits:create',
  MY_VISITS_READ: 'my_visits:read',
  MY_VISITS_UPDATE: 'my_visits:update',
  MY_VISITS_DELETE: 'my_visits:delete',

  OTHER_VISITS_CREATE: 'other_visits:create',
  OTHER_VISITS_READ: 'other_visits:read',
  OTHER_VISITS_UPDATE: 'other_visits:update',
  OTHER_VISITS_DELETE: 'other_visits:delete',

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

  ROLES_CREATE: 'roles:create',
  ROLES_READ: 'roles:read',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',

  STAFF_READ: 'staff:read',
  TREASURY_READ: 'treasury:read',

  STOCK_CREATE: 'stock:create',
  STOCK_READ: 'stock:read',
  STOCK_UPDATE: 'stock:update',
  STOCK_DELETE: 'stock:delete',

  EXPENSES_CREATE: 'expenses:create',
  EXPENSES_READ: 'expenses:read',
  EXPENSES_DELETE: 'expenses:delete',

  SUBSCRIPTION_READ: 'subscription:read',
  SUBSCRIPTION_MANAGE: 'subscription:manage',

  NOTIFICATIONS_READ: 'notifications:read',
  NOTIFICATIONS_UPDATE: 'notifications:update',

  ALLERGIES_CREATE: 'allergies:create',
  ALLERGIES_READ: 'allergies:read',
  ALLERGIES_UPDATE: 'allergies:update',
  ALLERGIES_DELETE: 'allergies:delete',

  FAMILIES_CREATE: 'families:create',
  FAMILIES_READ: 'families:read',
  FAMILIES_UPDATE: 'families:update',
  FAMILIES_DELETE: 'families:delete',

  MEDICINES_CREATE: 'medicines:create',
  MEDICINES_READ: 'medicines:read',
  MEDICINES_UPDATE: 'medicines:update',
  MEDICINES_DELETE: 'medicines:delete',

  STAFF_MANAGE: 'staff:manage'
} as const satisfies Record<string, Permission>;
