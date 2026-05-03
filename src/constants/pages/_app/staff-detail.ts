import type { PermissionCategory } from '@/@types/pages/_app/staff-detail/permission-constants';
import type { StaffPermissionGroup } from '@/lib/convex/data/staff';

export const ACTION_ORDER = [
  'read',
  'read_all',
  'create',
  'update',
  'manage_members',
  'refund',
  'create_update_self',
  'create_update_others',
  'attach',
  'download',
  'refill'
] as const;

export type StaffPermissionBucket = 'view' | 'create' | 'edit';

/** Maps each API action to a header column (View / Create / Edit). */
export const STAFF_PERMISSION_ACTION_BUCKET: Record<
  string,
  StaffPermissionBucket
> = {
  read: 'view',
  read_all: 'view',
  download: 'view',
  create: 'create',
  create_update_self: 'create',
  attach: 'create',
  update: 'edit',
  manage_members: 'edit',
  refund: 'edit',
  create_update_others: 'edit',
  refill: 'edit'
};

export const STAFF_PERMISSION_BUCKET_ORDER: readonly StaffPermissionBucket[] = [
  'view',
  'create',
  'edit'
];

export const PERMISSION_SECTION_COLUMN_COUNT = 4;

export const STAFF_PERMISSION_ACTION_SECTION: Record<string, string> = {
  read: 'view',
  read_all: 'view_all',
  create: 'create',
  update: 'edit',
  manage_members: 'manage_members',
  refund: 'refund',
  create_update_self: 'create_update_self',
  create_update_others: 'create_update_others',
  attach: 'attach',
  download: 'download',
  refill: 'refill'
};

export const STAFF_PERMISSION_SECTION_TITLE_ACTION: Record<string, string> = {
  view: 'read',
  view_all: 'read_all',
  create: 'create',
  edit: 'update',
  manage_members: 'manage_members',
  refund: 'refund',
  create_update_self: 'create_update_self',
  create_update_others: 'create_update_others',
  attach: 'attach',
  download: 'download',
  refill: 'refill'
};

export const STAFF_PERMISSION_SECTION_ORDER = [
  'view',
  'create',
  'edit',
  'manage_members',
  'refund',
  'create_update_self',
  'create_update_others',
  'attach',
  'download',
  'refill',
  'view_all'
] as const;

/** i18n keys under staffPermissions.* for stacked grid header tiers 1–3 (row 4 is bucket titles). */
export const PERMISSION_GRID_HEADER_TIERS = [
  'headerTierOne',
  'headerTierTwo',
  'headerTierThree'
] as const;

export type PermissionGridHeaderTierKey =
  (typeof PERMISSION_GRID_HEADER_TIERS)[number];

export const MERGED_RESOURCE_KEY = 'staff_roles';
export const RESOURCES_TO_MERGE = new Set(['staff', 'roles']);
export const DASHBOARD_INFORMATION_RESOURCE_KEY = 'dashboard_information';
export const DASHBOARD_INFORMATION_RESOURCES = new Set(['dashboard']);

export const PERMISSION_CATEGORIES: PermissionCategory[] = [
  {
    key: 'dashboard',
    labelKey: 'staffPermissions.categories.dashboard',
    resources: [DASHBOARD_INFORMATION_RESOURCE_KEY]
  },
  {
    key: 'patients',
    labelKey: 'staffPermissions.categories.patients',
    resources: ['patients']
  },
  {
    key: 'stock',
    labelKey: 'staffPermissions.categories.stock',
    resources: ['stock']
  },
  {
    key: 'families',
    labelKey: 'staffPermissions.categories.families',
    resources: ['families']
  },
  {
    key: 'invoices',
    labelKey: 'staffPermissions.categories.invoices',
    resources: ['invoices']
  },
  {
    key: 'visitsTreatmentPlans',
    labelKey: 'staffPermissions.categories.visitsTreatmentPlans',
    resources: ['visits_treatment_plans']
  },
  {
    key: 'prescriptions',
    labelKey: 'staffPermissions.categories.prescriptions',
    resources: ['prescriptions']
  },
  {
    key: 'reports',
    labelKey: 'staffPermissions.categories.reports',
    resources: ['reports']
  },
  {
    key: 'staff',
    labelKey: 'staffPermissions.categories.staff',
    resources: ['staff']
  },
  {
    key: 'branches',
    labelKey: 'staffPermissions.categories.branches',
    resources: ['branches']
  },
  {
    key: 'treatments',
    labelKey: 'staffPermissions.categories.treatments',
    resources: ['treatments']
  },
  {
    key: 'allergies',
    labelKey: 'staffPermissions.categories.allergies',
    resources: ['allergies']
  },
  {
    key: 'medicines',
    labelKey: 'staffPermissions.categories.medicines',
    resources: ['medicines']
  }
];

function toDisplayPermissionResourceKey(resource: string): string {
  if (DASHBOARD_INFORMATION_RESOURCES.has(resource)) {
    return DASHBOARD_INFORMATION_RESOURCE_KEY;
  }

  return RESOURCES_TO_MERGE.has(resource) ? MERGED_RESOURCE_KEY : resource;
}

/** Order of permission rows without category headings (staff/roles collapsed to MERGED_RESOURCE_KEY). */
export const DISPLAY_PERMISSION_RESOURCE_KEYS: readonly string[] = (() => {
  const ordered: string[] = [];
  const seen = new Set<string>();

  for (const category of PERMISSION_CATEGORIES) {
    for (const resource of category.resources) {
      const key = toDisplayPermissionResourceKey(resource);

      if (!seen.has(key)) {
        seen.add(key);
        ordered.push(key);
      }
    }
  }

  return ordered;
})();

export const HIDDEN_PERMISSIONS: readonly string[] = [];

export const PERMISSION_DEPENDENCY_ORDER = [
  'read',
  'create',
  'update',
  'delete',
  'manage'
] as const;

export const UI_PERMISSION_BACKEND_PERMISSION_NAMES: Record<
  string,
  readonly string[]
> = {
  'dashboard:read': ['dashboard:read'],
  'patients:read': ['patients:read'],
  'patients:read_all': ['patients:read'],
  'patients:create': ['patients:create'],
  'patients:update': ['patients:update'],
  'families:read': ['families:read'],
  'families:update': ['families:update'],
  'families:manage_members': ['families:update'],
  'invoices:read': ['my_invoices:read'],
  'invoices:read_all': ['other_invoices:read'],
  'invoices:refund': ['payments:create'],
  'visits_treatment_plans:read': ['my_visits:read', 'my_treatment_plans:read'],
  'visits_treatment_plans:read_all': [
    'other_visits:read',
    'other_treatment_plans:read'
  ],
  'visits_treatment_plans:create_update_self': [
    'my_visits:create',
    'my_visits:update',
    'my_treatment_plans:create',
    'my_treatment_plans:update'
  ],
  'visits_treatment_plans:create_update_others': [
    'other_visits:create',
    'other_visits:update',
    'other_treatment_plans:create',
    'other_treatment_plans:update'
  ],
  'prescriptions:read': ['my_prescriptions:read', 'other_prescriptions:read'],
  'prescriptions:create': ['my_prescriptions:create'],
  'prescriptions:attach': ['my_prescriptions:issue'],
  'reports:read': ['exports:read'],
  'reports:create': ['exports:create'],
  'reports:download': ['exports:read'],
  'staff:read': ['staff:read', 'roles:read'],
  'staff:create': ['staff:invite', 'roles:create'],
  'staff:update': ['staff:manage', 'roles:update'],
  'branches:read': ['branches:read'],
  'branches:create': ['branches:create'],
  'stock:read': ['stock:read'],
  'stock:create': ['stock:create'],
  'stock:update': ['stock:update'],
  'stock:refill': ['stock:update'],
  'treatments:read': ['treatments:read'],
  'treatments:create': ['treatments:create'],
  'treatments:update': ['treatments:update'],
  'allergies:read': ['allergies:read'],
  'allergies:create': ['allergies:create'],
  'allergies:update': ['allergies:update'],
  'medicines:read': ['medicines:read'],
  'medicines:create': ['medicines:create'],
  'medicines:update': ['medicines:update']
};

function permission(resource: string, action: string) {
  const name = `${resource}:${action}`;

  return {
    id: `ui:${name}`,
    name,
    description: null,
    resource,
    action,
    createdAt: '2026-05-03T00:00:00.000Z'
  };
}

function group(resource: string, actions: string[]): StaffPermissionGroup {
  return {
    resource,
    permissions: actions.map((action) => permission(resource, action))
  };
}

export const STAFF_PERMISSION_UI_GROUPS: StaffPermissionGroup[] = [
  group('dashboard', ['read']),
  group('patients', ['read', 'read_all', 'create', 'update']),
  group('families', ['read', 'update', 'manage_members']),
  group('invoices', ['read', 'read_all', 'refund']),
  group('visits_treatment_plans', [
    'read',
    'read_all',
    'create_update_self',
    'create_update_others'
  ]),
  group('prescriptions', ['read', 'create', 'attach']),
  group('reports', ['read', 'create', 'download']),
  group('staff', ['read', 'create', 'update']),
  group('branches', ['read', 'create']),
  group('stock', ['read', 'create', 'update', 'refill']),
  group('treatments', ['read', 'create', 'update']),
  group('allergies', ['read', 'create', 'update']),
  group('medicines', ['read', 'create', 'update'])
];
