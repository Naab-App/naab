import type { VisitsTreatmentPlansPermissionsState } from '@/hooks/common/visits-treatment-plans-permissions';
import type { CreateVisitDialogOpenOptions } from '@/stores/dialogs/store';

type CreateVisitEditData = NonNullable<CreateVisitDialogOpenOptions['editData']>;

interface CreateVisitPermissionContext {
  isPermissionsReady: boolean;
  visitsTreatmentPlansPermissions: VisitsTreatmentPlansPermissionsState;
  isEditMode: boolean;
  editData: CreateVisitEditData | null;
  permissionDentistId: string | null;
}

type CreateVisitPermissionMode = 'gate' | 'modify';

function evaluateCreateVisitDialogPermission(
  options: CreateVisitPermissionContext,
  mode: CreateVisitPermissionMode
): boolean {
  if (!options.isPermissionsReady) {
    return mode === 'gate';
  }
  if (!options.visitsTreatmentPlansPermissions.canView) {
    return false;
  }
  if (options.isEditMode && options.editData) {
    return options.visitsTreatmentPlansPermissions.canMutateVisitForDentist(
      options.editData.dentistId
    );
  }
  if (mode === 'gate' && !options.permissionDentistId) {
    return true;
  }

  return options.visitsTreatmentPlansPermissions.canCreateEditForDentist(
    options.permissionDentistId
  );
}

export function resolveCreateVisitPermissionDentistId(options: {
  isEditMode: boolean;
  editData: CreateVisitEditData | null;
  isFormDirty: boolean;
  dentistIdWatch: string | undefined;
  openOptions: CreateVisitDialogOpenOptions | null | undefined;
  currentUserDentistId: string | undefined;
}): string | null {
  if (options.isEditMode && options.editData) {
    return options.editData.dentistId;
  }
  if (options.isFormDirty) {
    return options.dentistIdWatch || null;
  }

  return (
    options.dentistIdWatch ||
    options.openOptions?.dentistId ||
    options.currentUserDentistId ||
    null
  );
}

export function hasCreateVisitDialogPermission(
  options: CreateVisitPermissionContext
): boolean {
  return evaluateCreateVisitDialogPermission(options, 'gate');
}

export function canModifyCreateVisitDialog(
  options: CreateVisitPermissionContext
): boolean {
  return evaluateCreateVisitDialogPermission(options, 'modify');
}
