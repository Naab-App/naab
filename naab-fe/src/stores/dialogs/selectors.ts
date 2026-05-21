import { useCallback, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { branchFunctions } from '@/lib/convex/client-functions';
import { toPatientListRequestArgs } from '@/lib/convex/data/patients';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import {
  type CreateVisitDialogOpenOptions,
  type DialogId,
  type DialogPayloads,
  useDialogsStore
} from '@/stores/dialogs/store';

function useDialogControls(id: DialogId) {
  const isOpen = useDialogsStore((s) => s.isOpen(id));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const toggleFn = useDialogsStore((s) => s.toggle);

  const open = useCallback(() => openFn(id), [openFn, id]);
  const close = useCallback(() => closeFn(id), [closeFn, id]);
  const toggle = useCallback(() => toggleFn(id), [toggleFn, id]);

  return useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle]
  );
}

function usePayloadDialog<T extends DialogId>(id: T) {
  const isOpen = useDialogsStore((s) => s.isOpen(id));
  const payload = useDialogsStore(
    (s) => s.getData(id) as DialogPayloads[T] | undefined
  );
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (data: DialogPayloads[T]) => {
      openFn(id, data);
    },
    [openFn, id]
  );
  const close = useCallback(() => closeFn(id), [closeFn, id]);

  return useMemo(
    () => ({ isOpen, payload, open, close }),
    [isOpen, payload, open, close]
  );
}

export const useMobileSidebarDialog = () => useDialogControls('mobileSidebar');

interface VisitValidationContext {
  canCreateVisit?: boolean;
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

  if (!convexClient) {
    return false;
  }

  useDialogsStore.getState().open('createVisit', options);

  const closeCreateVisitIfCurrentPayload = () => {
    const dialogsStore = useDialogsStore.getState();
    if (dialogsStore.getData('createVisit') === options) {
      dialogsStore.close('createVisit');
    }
  };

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
    closeCreateVisitIfCurrentPayload();
    toast.info(
      t(
        'patientDetail.createVisitDialog.noPatientsToast',
        'You currently do not have any patients.'
      )
    );

    return false;
  }

  if (patientCheck === 'failed') {
    closeCreateVisitIfCurrentPayload();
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
    closeCreateVisitIfCurrentPayload();
    toast.info(
      t(
        'patientDetail.createVisitDialog.noBranchesToast',
        'No active branches available. Please add a branch first.'
      )
    );

    return false;
  }

  if (branchCheck === 'failed') {
    closeCreateVisitIfCurrentPayload();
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

export const useSendSmsDialog = () => usePayloadDialog('sendSms');
