export const ACTION_ORDER = ['read', 'create', 'update', 'delete', 'manage'] as const;

export type PermissionAction = (typeof ACTION_ORDER)[number];

export interface PermissionCategory {
  key: string;
  labelKey: string;
  resources: string[];
}

export const PERMISSION_CATEGORIES: PermissionCategory[] = [
  {
    key: 'patientCare',
    labelKey: 'staffPermissions.categories.patientCare',
    resources: ['patients', 'appointments', 'treatment_plans']
  },
  {
    key: 'billing',
    labelKey: 'staffPermissions.categories.billing',
    resources: ['invoices', 'payments', 'treasury']
  },
  {
    key: 'management',
    labelKey: 'staffPermissions.categories.management',
    resources: ['dentists', 'branches', 'staff', 'roles', 'stock', 'uploads']
  }
];

export const HIDDEN_PERMISSIONS = ['invoices:issue', 'invoices:cancel'];
