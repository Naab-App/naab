import { useCallback } from 'react';
import type { PermissionRequirement } from '@/@types/common/permissions';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import type { Permission } from '@/constants/core/permissions';
import {
  canAccess as evaluateCanAccess,
  hasAllPermission as evaluateHasAllPermission,
  hasPermission as evaluateHasPermission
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
  const commissionRate = permissionsData?.commissionRate ?? 0;
  const isPermissionsReady =
    isEnabled && activeClinic != null && permissionsData !== undefined;

  const hasPermission = useCallback(
    (permission: Permission) =>
      evaluateHasPermission(permissionsData, permission),
    [permissionsData]
  );
  const hasAllPermission = useCallback(
    (permissions: readonly Permission[]) =>
      evaluateHasAllPermission(permissionsData, permissions),
    [permissionsData]
  );
  const canAccess = useCallback(
    (requirement: PermissionRequirement | null | undefined) =>
      evaluateCanAccess(permissionsData, requirement),
    [permissionsData]
  );

  return {
    permissionsData,
    role,
    isOwner,
    dentistId,
    dentistColor,
    commissionRate,
    isPermissionsReady,
    hasPermission,
    hasAllPermission,
    canAccess
  };
}
