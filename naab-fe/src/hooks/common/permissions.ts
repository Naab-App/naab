import { useCallback } from 'react';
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
  const permissionsQuery = staffHooks.useGetStaffContext({
    enabled: isEnabled && !!activeClinic?.id
  });
  const permissionsData = permissionsQuery.data;

  const canUsePermissions = !!permissionsData;
  const isOwner = canUsePermissions
    ? (permissionsData?.isOwner ?? false)
    : false;
  const role = canUsePermissions ? (permissionsData?.role ?? '') : '';
  const dentistId = canUsePermissions
    ? ((permissionsData as { dentistId?: string | null })?.dentistId ?? null)
    : null;
  const dentistColor = canUsePermissions
    ? ((permissionsData as { dentistColor?: string | null })?.dentistColor ??
      null)
    : null;
  const isDentist = dentistId !== null;
  const commissionRate = canUsePermissions
    ? ((permissionsData as { commissionRate?: number })?.commissionRate ?? 0)
    : 0;

  const isPermissionsReady =
    isEnabled &&
    activeClinic !== undefined &&
    activeClinic !== null &&
    permissionsData !== undefined;
  const can = useCallback(
    (permission: Permission) => hasPermission(permissionsData, permission),
    [permissionsData]
  );
  const canAny = useCallback(
    (permissions: readonly Permission[]) =>
      hasAnyPermission(permissionsData, permissions),
    [permissionsData]
  );
  const canAll = useCallback(
    (permissions: readonly Permission[]) =>
      hasAllPermission(permissionsData, permissions),
    [permissionsData]
  );
  const canAccess = useCallback(
    (requirement: PermissionRequirement | null | undefined) =>
      canAccessPermissionRequirement(permissionsData, requirement),
    [permissionsData]
  );
  const canAccessRow = useCallback(
    <TData>(
      row: TData,
      requirement: RowPermissionRequirement<TData> | null | undefined
    ) => canAccessRowPermissionRequirement(permissionsData, row, requirement),
    [permissionsData]
  );

  return {
    permissionsData,
    role,
    isOwner,
    dentistId,
    dentistColor,
    isDentist,
    commissionRate,
    isPermissionsReady,
    can,
    canAny,
    canAll,
    canAccess,
    canAccessRow,
    hasPermission: can,
    hasAnyPermission: canAny,
    hasAllPermission: canAll
  };
}
