import type { Permission } from '@/@types/generated/permissions';

export type { Permission };

export const PERMISSIONS = {
  DASHBOARD_READ: 'dashboard:read',

  CLINIC_READ: 'clinic:read',
  CLINIC_DENTIST_INFORMATION: 'clinic:dentist_information',
  CLINIC_FINANCIALS: 'clinic:financials',

  PATIENTS_CREATE: 'patients:create',
  PATIENTS_READ: 'patients:read',
  PATIENTS_READ_ALL: 'patients:read_all',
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

  MY_TREATMENT_PLANS_CREATE: 'my_treatment_plans:create',
  MY_TREATMENT_PLANS_READ: 'my_treatment_plans:read',
  MY_TREATMENT_PLANS_UPDATE: 'my_treatment_plans:update',
  MY_TREATMENT_PLANS_DELETE: 'my_treatment_plans:delete',

  OTHER_TREATMENT_PLANS_CREATE: 'other_treatment_plans:create',
  OTHER_TREATMENT_PLANS_READ: 'other_treatment_plans:read',
  OTHER_TREATMENT_PLANS_UPDATE: 'other_treatment_plans:update',
  OTHER_TREATMENT_PLANS_DELETE: 'other_treatment_plans:delete',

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

  MY_INVOICES_READ: 'my_invoices:read',
  MY_INVOICES_UPDATE: 'my_invoices:update',
  MY_INVOICES_DELETE: 'my_invoices:delete',
  OTHER_INVOICES_READ: 'other_invoices:read',
  OTHER_INVOICES_UPDATE: 'other_invoices:update',
  OTHER_INVOICES_DELETE: 'other_invoices:delete',
  INVOICES_CREATE: 'invoices:create',
  INVOICES_READ: 'invoices:read',
  INVOICES_READ_ALL: 'invoices:read_all',
  INVOICES_UPDATE: 'invoices:update',
  INVOICES_DELETE: 'invoices:delete',
  INVOICES_ISSUE: 'invoices:issue',
  INVOICES_CANCEL: 'invoices:cancel',
  INVOICES_REFUND: 'invoices:refund',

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
  STAFF_INVITE: 'staff:invite',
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
  FAMILIES_MANAGE_MEMBERS: 'families:manage_members',

  MEDICINES_CREATE: 'medicines:create',
  MEDICINES_READ: 'medicines:read',
  MEDICINES_UPDATE: 'medicines:update',
  MEDICINES_DELETE: 'medicines:delete',

  MY_PRESCRIPTIONS_READ: 'my_prescriptions:read',
  MY_PRESCRIPTIONS_CREATE: 'my_prescriptions:create',
  MY_PRESCRIPTIONS_UPDATE: 'my_prescriptions:update',
  OTHER_PRESCRIPTIONS_READ: 'other_prescriptions:read',
  PRESCRIPTIONS_READ: 'prescriptions:read',
  PRESCRIPTIONS_CREATE: 'my_prescriptions:create',
  PRESCRIPTIONS_UPDATE: 'my_prescriptions:update',

  REPORTS_READ: 'exports:read',
  REPORTS_CREATE: 'exports:create',

  STAFF_CREATE: 'staff:invite',
  STAFF_UPDATE: 'staff:update',
  STAFF_MANAGE: 'staff:manage',

  STOCK_REFILL: 'stock:refill',

  TREATMENTS_CREATE: 'treatments:create',
  TREATMENTS_READ: 'treatments:read',
  TREATMENTS_UPDATE: 'treatments:update'
} as const satisfies Record<string, Permission>;
