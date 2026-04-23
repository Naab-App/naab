import type { PermissionCategory } from '@/@types/pages/_app/staff-detail/permission-constants';
import { PERMISSIONS } from '@/constants/core/permissions';

export const ACTION_ORDER = [
  'read',
  'create',
  'update',
  'delete',
  'manage'
] as const;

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

export const PERMISSION_DEPENDENCY_ORDER = [
  'read',
  'create',
  'update',
  'delete',
  'manage'
] as const;

export const MERGED_RESOURCE_KEY = 'staff_roles';
export const RESOURCES_TO_MERGE = new Set(['staff', 'roles']);
