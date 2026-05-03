import type { PermissionRequirement } from '@/@types/common/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';

export type PrescriptionDialogPermissionMode = 'create' | 'edit';

export function getPrescriptionDialogPermission(
  mode: PrescriptionDialogPermissionMode
): PermissionRequirement {
  return {
    permission:
      mode === 'edit'
        ? PERMISSIONS.PRESCRIPTIONS_UPDATE
        : PERMISSIONS.PRESCRIPTIONS_CREATE
  };
}

export function getPrescriptionEditPermission(): PermissionRequirement {
  return getPrescriptionDialogPermission('edit');
}
