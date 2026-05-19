import type { Permission } from '@/@types/generated/permissions';
import { PERMISSIONS as SHARED_PERMISSIONS } from '@naab/shared/rbac';

export type { Permission };

const FE_UNUSED_SHARED_PERMISSION_KEYS = [
  'BRANCHES_DELETE',
  'DENTISTS_CREATE',
  'DENTISTS_DELETE',
  'DENTISTS_READ',
  'DENTISTS_UPDATE',
  'EXPENSES_CREATE',
  'EXPENSES_DELETE',
  'EXPENSES_READ',
  'MY_INVOICES_CANCEL',
  'MY_INVOICES_CREATE',
  'MY_INVOICES_ISSUE',
  'MY_PRESCRIPTIONS_DELETE',
  'MY_PRESCRIPTIONS_ISSUE',
  'NOTIFICATIONS_READ',
  'NOTIFICATIONS_UPDATE',
  'OTHER_INVOICES_CANCEL',
  'OTHER_INVOICES_CREATE',
  'OTHER_INVOICES_ISSUE',
  'OTHER_PRESCRIPTIONS_CREATE',
  'OTHER_PRESCRIPTIONS_DELETE',
  'OTHER_PRESCRIPTIONS_ISSUE',
  'OTHER_PRESCRIPTIONS_UPDATE',
  'PATIENT_ATTACHMENTS_CREATE',
  'PATIENT_ATTACHMENTS_DELETE',
  'PATIENT_ATTACHMENTS_READ',
  'PATIENT_ATTACHMENTS_UPDATE',
  'PAYMENTS_CREATE',
  'PAYMENTS_READ',
  'ROLES_CREATE',
  'ROLES_DELETE',
  'STOCK_DELETE',
  'SUBSCRIPTION_MANAGE',
  'TREASURY_READ',
  'TREATMENTS_DELETE',
  'UPLOADS_DELETE'
] as const satisfies readonly (keyof typeof SHARED_PERMISSIONS)[];

type FeUnusedSharedPermissionKey =
  (typeof FE_UNUSED_SHARED_PERMISSION_KEYS)[number];

type FeSharedPermissionKey = Exclude<
  keyof typeof SHARED_PERMISSIONS,
  FeUnusedSharedPermissionKey
>;

function pickSharedPermissions(): Pick<
  typeof SHARED_PERMISSIONS,
  FeSharedPermissionKey
> {
  const excluded = new Set<string>(FE_UNUSED_SHARED_PERMISSION_KEYS);
  const picked = {} as Record<FeSharedPermissionKey, Permission>;

  for (const key of Object.keys(
    SHARED_PERMISSIONS
  ) as FeSharedPermissionKey[]) {
    if (!excluded.has(key)) {
      picked[key] = SHARED_PERMISSIONS[key] as Permission;
    }
  }

  return picked as Pick<typeof SHARED_PERMISSIONS, FeSharedPermissionKey>;
}

export const PERMISSIONS = {
  ...pickSharedPermissions(),

  PRESCRIPTIONS_READ: SHARED_PERMISSIONS.MY_PRESCRIPTIONS_READ,
  PRESCRIPTIONS_CREATE: SHARED_PERMISSIONS.MY_PRESCRIPTIONS_CREATE,
  PRESCRIPTIONS_UPDATE: SHARED_PERMISSIONS.MY_PRESCRIPTIONS_UPDATE,

  REPORTS_READ: SHARED_PERMISSIONS.EXPORTS_READ,
  REPORTS_CREATE: SHARED_PERMISSIONS.EXPORTS_CREATE
} as const satisfies Record<string, Permission>;
