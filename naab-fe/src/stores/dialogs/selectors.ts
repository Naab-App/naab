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
  type SendSmsDialogPayload,
  useDialogsStore
} from '@/stores/dialogs/store';

function useSimpleDialog(id: DialogId) {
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

export const useMobileSidebarDialog = () => useSimpleDialog('mobileSidebar');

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

  let hasPatients: boolean;
  try {
    const patients = await convexClient.query(
      convexApi.patients.list,
      toPatientListRequestArgs({
        page: 1,
        limit: 20
      })
    );
    hasPatients = patients.data.length > 0;
  } catch {
    hasPatients = false;
  }

  if (!hasPatients) {
    closeCreateVisitIfCurrentPayload();
    toast.error(
      t(
        'patientDetail.createVisitDialog.noPatientsToast',
        'You currently do not have any patients.'
      )
    );

    return false;
  }

  const branchParams = { page: 1, limit: 100, isActive: true as const };
  let hasBranches: boolean;
  try {
    const branches = await branchFunctions.getBranches(branchParams);
    hasBranches = branches.data.length > 0;
  } catch {
    hasBranches = false;
  }

  if (!hasBranches) {
    closeCreateVisitIfCurrentPayload();
    toast.error(
      t(
        'patientDetail.createVisitDialog.noBranchesToast',
        'No active branches available. Please add a branch first.'
      )
    );

    return false;
  }

  return true;
}

export const useSendSmsDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('sendSms'));
  const payload = useDialogsStore((s) => s.getData('sendSms'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (data: SendSmsDialogPayload) => {
      openFn('sendSms', data);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('sendSms'), [closeFn]);

  return useMemo(
    () => ({ isOpen, payload, open, close }),
    [isOpen, payload, open, close]
  );
};
