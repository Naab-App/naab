import type { PermissionCategory } from '@/@types/pages/_app/staff-detail/permission-constants';
import type { StaffPermissionGroup } from '@/lib/convex/data/staff';

export const ACTION_ORDER = [
  'read',
  'dentist_information',
  'financials',
  'read_all',
  'create',
  'update',
  'delete',
  'manage_members',
  'refund',
  'create_update_self',
  'create_update_others',
  'download',
  'refill'
] as const;

export type StaffPermissionBucket = 'view' | 'create' | 'edit';

type PermissionBucketMap = Record<string, StaffPermissionBucket>;
type PermissionStringMap = Record<string, string>;

export const STAFF_PERMISSION_ACTION_BUCKET: PermissionBucketMap = {
  read: 'view',
  dentist_information: 'view',
  financials: 'view',
  read_all: 'view',
  download: 'view',
  create: 'create',
  create_update_self: 'create',
  update: 'edit',
  delete: 'edit',
  manage_members: 'edit',
  refund: 'edit',
  create_update_others: 'edit',
  refill: 'edit'
};

export const PERMISSION_SECTION_COLUMN_COUNT = 3;

export const PERMISSION_MATRIX_GRID_CLASS =
  'grid min-w-[560px] grid-cols-[minmax(12rem,1.05fr)_repeat(3,minmax(7rem,1fr))]';

export const STANDARD_ACCESS_SECTION_IDS = [
  'view',
  'create',
  'edit'
] as const;

export const CLINIC_SECTION_IDS = [
  'view',
  'dentist_information',
  'financials'
] as const;

export const STAFF_PERMISSION_ACTION_SECTION: PermissionStringMap = {
  read: 'view',
  dentist_information: 'dentist_information',
  financials: 'financials',
  read_all: 'view_all',
  create: 'create',
  update: 'edit',
  delete: 'edit',
  manage_members: 'manage_members',
  refund: 'refund',
  create_update_self: 'clinical_create_edit',
  create_update_others: 'clinical_create_edit',
  download: 'download',
  refill: 'refill'
};

export const STAFF_PERMISSION_SECTION_TITLE_ACTION: PermissionStringMap = {
  view: 'read',
  dentist_information: 'dentistInformation',
  financials: 'financials',
  view_all: 'read_all',
  create: 'create',
  create_edit: 'createEdit',
  edit: 'update',
  manage_members: 'manage_members',
  refund: 'refund',
  clinical_create_edit: 'clinicalCreateEdit',
  download: 'download',
  refill: 'refill'
};

export const STAFF_PERMISSION_SECTION_ORDER = [
  'view',
  'dentist_information',
  'financials',
  'create',
  'edit',
  'manage_members',
  'refund',
  'clinical_create_edit',
  'download',
  'refill',
  'view_all'
] as const;

export const MERGED_RESOURCE_KEY = 'staff_roles';
export const RESOURCES_TO_MERGE = new Set(['staff', 'roles']);
export const CLINIC_RESOURCE_KEY = 'clinic';
export const DASHBOARD_INFORMATION_RESOURCE_KEY = 'dashboard_information';
export const DASHBOARD_INFORMATION_RESOURCES = new Set(['dashboard']);

const PERMISSION_CATEGORY_SPECS = [
  ['dashboard', DASHBOARD_INFORMATION_RESOURCE_KEY],
  ['clinic', CLINIC_RESOURCE_KEY],
  ['patients', 'patients'],
  ['stock', 'stock'],
  ['families', 'families'],
  ['invoices', 'invoices'],
  ['visitsTreatmentPlans', 'visits_treatment_plans'],
  ['reports', 'reports'],
  ['staff', 'staff'],
  ['branches', 'branches'],
  ['treatments', 'treatments'],
  ['allergies', 'allergies'],
  ['medicines', 'medicines'],
  ['prescriptions', 'prescriptions']
] as const;

const PERMISSION_CATEGORIES: PermissionCategory[] =
  PERMISSION_CATEGORY_SPECS.map(([key, resource]) => ({
    key,
    labelKey: `staffPermissions.categories.${key}`,
    resources: [resource]
  }));

function toDisplayPermissionResourceKey(resource: string): string {
  if (DASHBOARD_INFORMATION_RESOURCES.has(resource)) {
    return DASHBOARD_INFORMATION_RESOURCE_KEY;
  }

  return RESOURCES_TO_MERGE.has(resource) ? MERGED_RESOURCE_KEY : resource;
}

export const DISPLAY_PERMISSION_RESOURCE_KEYS: readonly string[] = [
  ...new Set(
    PERMISSION_CATEGORIES.flatMap((category) =>
      category.resources.map(toDisplayPermissionResourceKey)
    )
  )
];

export const HIDDEN_PERMISSIONS: readonly string[] = [];

const backend = (...names: string[]) => names;

export const UI_PERMISSION_BACKEND_PERMISSION_NAMES: Record<
  string,
  readonly string[]
> = {
  'dashboard:read': backend('dashboard:read'),
  'clinic:read': backend('clinic:read'),
  'clinic:dentist_information': backend('clinic:dentist_information'),
  'clinic:financials': backend('clinic:financials'),
  'patients:read': backend('patients:read', 'patients:read_all'),
  'patients:read_all': backend('patients:read_all'),
  'patients:create': backend('patients:create'),
  'patients:update': backend('patients:update'),
  'families:read': backend('families:read'),
  'families:create': backend('families:create'),
  'families:update': backend('families:update'),
  'families:manage_members': backend('families:manage_members'),
  'invoices:read': backend('my_invoices:read'),
  'invoices:read_all': backend('other_invoices:read'),
  'invoices:refund': backend(
    'my_invoices:update',
    'my_invoices:delete',
    'other_invoices:update',
    'other_invoices:delete'
  ),
  'visits_treatment_plans:read': backend(
    'my_visits:read',
    'my_treatment_plans:read'
  ),
  'visits_treatment_plans:read_all': backend(
    'other_visits:read',
    'other_treatment_plans:read'
  ),
  'visits_treatment_plans:create_update_self': backend(
    'my_visits:create',
    'my_visits:update',
    'my_treatment_plans:create',
    'my_treatment_plans:update'
  ),
  'visits_treatment_plans:create_update_others': backend(
    'other_visits:create',
    'other_visits:update',
    'other_treatment_plans:create',
    'other_treatment_plans:update'
  ),
  'prescriptions:read': backend(
    'my_prescriptions:read',
    'other_prescriptions:read'
  ),
  'prescriptions:create': backend('my_prescriptions:create'),
  'prescriptions:update': backend('my_prescriptions:update'),
  'reports:read': backend('exports:read'),
  'reports:create': backend('exports:create'),
  'staff:read': backend('staff:read', 'roles:read'),
  'staff:create': backend('staff:invite', 'roles:read'),
  'staff:update': backend('staff:manage', 'roles:update'),
  'branches:read': backend('branches:read'),
  'branches:create': backend('branches:create'),
  'stock:read': backend('stock:read'),
  'stock:create': backend('stock:create'),
  'stock:update': backend('stock:update'),
  'stock:refill': backend('stock:refill'),
  'treatments:read': backend('treatments:read'),
  'treatments:create': backend('treatments:create'),
  'treatments:update': backend('treatments:update'),
  'allergies:read': backend('allergies:read'),
  'allergies:create': backend('allergies:create'),
  'allergies:update': backend('allergies:update'),
  'allergies:delete': backend('allergies:delete'),
  'medicines:read': backend('medicines:read'),
  'medicines:create': backend('medicines:create'),
  'medicines:update': backend('medicines:update')
};

function group(resource: string, actions: string[]): StaffPermissionGroup {
  return {
    resource,
    permissions: actions.map((action) => {
      const name = `${resource}:${action}`;

      return {
        id: `ui:${name}`,
        name,
        description: null,
        resource,
        action,
        createdAt: '2026-05-03T00:00:00.000Z'
      };
    })
  };
}

const STAFF_PERMISSION_UI_GROUP_SPECS: readonly (readonly [
  string,
  readonly string[]
])[] = [
  ['dashboard', ['read']],
  ['clinic', ['read', 'dentist_information', 'financials']],
  ['patients', ['read', 'create', 'update']],
  ['families', ['read', 'create', 'update', 'manage_members']],
  ['invoices', ['read', 'read_all', 'refund']],
  [
    'visits_treatment_plans',
    ['read', 'read_all', 'create_update_self', 'create_update_others']
  ],
  ['prescriptions', ['read', 'create', 'update']],
  ['reports', ['read', 'create']],
  ['staff', ['read', 'create', 'update']],
  ['branches', ['read', 'create']],
  ['stock', ['read', 'create', 'update', 'refill']],
  ['treatments', ['read', 'create', 'update']],
  ['allergies', ['read', 'create', 'update', 'delete']],
  ['medicines', ['read', 'create', 'update']]
];

export const STAFF_PERMISSION_UI_GROUPS: StaffPermissionGroup[] =
  STAFF_PERMISSION_UI_GROUP_SPECS.map(([resource, actions]) =>
    group(resource, [...actions])
  );
