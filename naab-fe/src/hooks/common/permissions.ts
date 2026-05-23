import { useMemo } from 'react';
import type {
  PermissionRequirement,
  RowPermissionRequirement
} from '@/@types/common/permissions';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import type { Permission } from '@/constants/core/permissions';
import {
  canAccess as canAccessPermissionRequirement,
  canAccessRow as canAccessRowPermissionRequirement,
  hasAllPermission,
  hasAnyPermission,
  hasPermission
} from '@/utils/core/permissions/permission-evaluator';

interface UsePermissionsOptions {
  enabled?: boolean;
}

export function usePermissions(options?: UsePermissionsOptions) {
  const isEnabled = options?.enabled ?? true;
  const activeClinic = clinicHooks.useGetActiveClinicSelection({
    enabled: isEnabled
  }).data;
  const permissionsData = staffHooks.useGetStaffContext({
    enabled: isEnabled && !!activeClinic?.id
  }).data;
  const isPermissionsReady =
    isEnabled && activeClinic != null && permissionsData !== undefined;

  return useMemo(
    () => ({
      permissionsData,
      role: permissionsData?.role ?? '',
      isOwner: permissionsData?.isOwner ?? false,
      dentistId: permissionsData?.dentistId ?? null,
      dentistColor: permissionsData?.dentistColor ?? null,
      commissionRate: permissionsData?.commissionRate ?? 0,
      isPermissionsReady,
      hasPermission: (permission: Permission) =>
        hasPermission(permissionsData, permission),
      hasAnyPermission: (permissions: readonly Permission[]) =>
        hasAnyPermission(permissionsData, permissions),
      hasAllPermission: (permissions: readonly Permission[]) =>
        hasAllPermission(permissionsData, permissions),
      canAccess: (requirement: PermissionRequirement | null | undefined) =>
        canAccessPermissionRequirement(permissionsData, requirement),
      canAccessRow: <TData>(
        row: TData,
        requirement: RowPermissionRequirement<TData> | null | undefined
      ) =>
        canAccessRowPermissionRequirement(permissionsData, row, requirement)
    }),
    [isPermissionsReady, permissionsData]
  );
}
