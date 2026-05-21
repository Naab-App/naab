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

  const isOwner = permissionsData?.isOwner ?? false;
  const role = permissionsData?.role ?? '';
  const dentistId = permissionsData?.dentistId ?? null;
  const dentistColor = permissionsData?.dentistColor ?? null;
  const isDentist = dentistId !== null;
  const commissionRate = permissionsData?.commissionRate ?? 0;
  const isPermissionsReady =
    isEnabled && activeClinic != null && permissionsData !== undefined;

  const permissionChecks = useMemo(() => {
    const can = (permission: Permission) =>
      hasPermission(permissionsData, permission);
    const canAny = (permissions: readonly Permission[]) =>
      hasAnyPermission(permissionsData, permissions);
    const canAll = (permissions: readonly Permission[]) =>
      hasAllPermission(permissionsData, permissions);
    const canAccess = (requirement: PermissionRequirement | null | undefined) =>
      canAccessPermissionRequirement(permissionsData, requirement);
    const canAccessRow = <TData>(
      row: TData,
      requirement: RowPermissionRequirement<TData> | null | undefined
    ) => canAccessRowPermissionRequirement(permissionsData, row, requirement);

    return { can, canAny, canAll, canAccess, canAccessRow };
  }, [permissionsData]);

  return {
    permissionsData,
    role,
    isOwner,
    dentistId,
    dentistColor,
    isDentist,
    commissionRate,
    isPermissionsReady,
    ...permissionChecks,
    hasPermission: permissionChecks.can,
    hasAnyPermission: permissionChecks.canAny,
    hasAllPermission: permissionChecks.canAll
  };
}
