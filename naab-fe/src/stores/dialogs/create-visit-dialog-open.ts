import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { branchFunctions } from '@/lib/convex/client-functions';
import { toPatientListRequestArgs } from '@/lib/convex/data/patients';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import {
  type CreateVisitDialogOpenOptions,
  useDialogsStore
} from '@/stores/dialogs/store';

interface VisitValidationContext {
  canCreateVisit?: boolean;
}

function closeCreateVisitIfCurrentPayload(
  options?: CreateVisitDialogOpenOptions
) {
  const dialogsStore = useDialogsStore.getState();
  if (dialogsStore.getData('createVisit') === options) {
    dialogsStore.close('createVisit');
  }
}

export function openCreateVisitDialog(
  options?: CreateVisitDialogOpenOptions,
  validation?: VisitValidationContext
): boolean {
  if (validation?.canCreateVisit === false) {
    return false;
  }

  if (!convexClient) {
    return false;
  }

  useDialogsStore.getState().open('createVisit', options);

  return true;
}

export async function validateOpenedCreateVisitDialog(
  t: TFunction,
  options?: CreateVisitDialogOpenOptions
): Promise<boolean> {
  if (!convexClient) {
    return false;
  }

  if (!useDialogsStore.getState().isOpen('createVisit')) {
    return false;
  }

  type PrerequisiteCheck = 'ok' | 'empty' | 'failed';

  let patientCheck: PrerequisiteCheck;
  try {
    const patients = await convexClient.query(
      convexApi.patients.list,
      toPatientListRequestArgs({ page: 1, limit: 20 })
    );
    patientCheck = patients.data.length > 0 ? 'ok' : 'empty';
  } catch {
    patientCheck = 'failed';
  }

  if (patientCheck === 'empty') {
    closeCreateVisitIfCurrentPayload(options);
    toast.info(
      t(
        'patientDetail.createVisitDialog.noPatientsToast',
        'You currently do not have any patients.'
      )
    );

    return false;
  }

  if (patientCheck === 'failed') {
    closeCreateVisitIfCurrentPayload(options);
    toast.error(
      t(
        'patientDetail.createVisitDialog.patientsLoadFailedToast',
        "Couldn't load patients. Please try again."
      )
    );

    return false;
  }

  const branchParams = { page: 1, limit: 100, isActive: true as const };
  let branchCheck: PrerequisiteCheck;
  try {
    const branches = await branchFunctions.getBranches(branchParams);
    branchCheck = branches.data.length > 0 ? 'ok' : 'empty';
  } catch {
    branchCheck = 'failed';
  }

  if (branchCheck === 'empty') {
    closeCreateVisitIfCurrentPayload(options);
    toast.info(
      t(
        'patientDetail.createVisitDialog.noBranchesToast',
        'No active branches available. Please add a branch first.'
      )
    );

    return false;
  }

  if (branchCheck === 'failed') {
    closeCreateVisitIfCurrentPayload(options);
    toast.error(
      t(
        'patientDetail.createVisitDialog.branchesLoadFailedToast',
        "Couldn't load branches. Please try again."
      )
    );

    return false;
  }

  return true;
}

export async function openCreateVisitWithValidation(
  t: TFunction,
  options?: CreateVisitDialogOpenOptions,
  validation?: VisitValidationContext
): Promise<boolean> {
  if (validation?.canCreateVisit === false) {
    toast.error(
      t(
        'patientDetail.createVisitDialog.noPermissionToast',
        "You don't have permission to create visits."
      )
    );

    return false;
  }

  const opened = openCreateVisitDialog(options, validation);
  if (!opened) {
    return false;
  }

  return validateOpenedCreateVisitDialog(t, options);
}
