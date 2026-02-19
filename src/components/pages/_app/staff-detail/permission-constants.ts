import { PERMISSIONS } from '@/constants/core/permissions';

export const ACTION_ORDER = [
  'read',
  'create',
  'update',
  'delete',
  'manage'
] as const;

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
    resources: ['patients', 'visits']
  },
  {
    key: 'billing',
    labelKey: 'staffPermissions.categories.billing',
    resources: ['invoices', 'payments']
  },
  {
    key: 'management',
    labelKey: 'staffPermissions.categories.management',
    resources: [
      'dentists',
      'branches',
      'staff_roles',
      'stock',
      'uploads',
      'treasury'
    ]
  }
];

export const HIDDEN_PERMISSIONS: readonly string[] = [
  PERMISSIONS.INVOICES_ISSUE,
  PERMISSIONS.INVOICES_CANCEL
];
