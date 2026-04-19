import { useCallback, useMemo } from 'react';
import { branchesKeys } from '@/api/branches/keys';
import { getBranchesFn } from '@/api/branches/requests';
import type { BranchListResponse } from '@/api/branches/types';
import {
  PATIENTS_QUERY_GC_TIME,
  PATIENTS_QUERY_STALE_TIME
} from '@/api/patients/cache-policy';
import { patientsKeys } from '@/api/patients/keys';
import { getPatientsSummaryFn } from '@/api/patients/requests';
import type { PatientSummaryListResponse } from '@/api/patients/types';
import { subscriptionsKeys } from '@/api/subscriptions/keys';
import type { SubscriptionUsageResponse } from '@/api/subscriptions/types';
import type { QueryClient } from '@tanstack/react-query';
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
  queryClient: QueryClient,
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

  const cachedPatients = queryClient.getQueryData<PatientSummaryListResponse>(
    patientsKeys.summary({ page: 1, limit: 20 })
  );

  let hasPatients = false;

  if (cachedPatients) {
    hasPatients = cachedPatients.data.length > 0;
  } else {
    try {
      const patients = await queryClient.fetchQuery({
        queryKey: patientsKeys.summary({ page: 1, limit: 20 }),
        queryFn: () => getPatientsSummaryFn({ page: 1, limit: 20 }),
        staleTime: PATIENTS_QUERY_STALE_TIME,
        gcTime: PATIENTS_QUERY_GC_TIME
      });
      hasPatients = patients.data.length > 0;
    } catch {
      hasPatients = false;
    }
  }

  if (!hasPatients) {
    toast.error(
      t(
        'patientDetail.createVisitDialog.noPatientsToast',
        'You currently do not have any patients.'
      )
    );

    return false;
  }

  const branchParams = { limit: 100, isActive: true };
  const cachedBranches = queryClient.getQueryData<BranchListResponse>(
    branchesKeys.list(branchParams)
  );

  let hasBranches = false;

  if (cachedBranches) {
    hasBranches = cachedBranches.data.length > 0;
  } else {
    try {
      const branches = await queryClient.fetchQuery({
        queryKey: branchesKeys.list(branchParams),
        queryFn: () => getBranchesFn(branchParams),
        staleTime: 1000 * 60 * 5
      });
      hasBranches = branches.data.length > 0;
    } catch {
      hasBranches = false;
    }
  }

  if (!hasBranches) {
    toast.error(
      t(
        'patientDetail.createVisitDialog.noBranchesToast',
        'No active branches available. Please add a branch first.'
      )
    );

    return false;
  }

  const cachedUsage = queryClient.getQueryData<SubscriptionUsageResponse>(
    subscriptionsKeys.usage()
  );

  if (cachedUsage) {
    const visitUsage = cachedUsage.visits;
    if (visitUsage && !visitUsage.unlimited && visitUsage.remaining <= 0) {
      toast.error(
        t('subscriptionLimits.visits', {
          used: visitUsage.used,
          limit: visitUsage.limit
        })
      );

      return false;
    }
  }

  useDialogsStore.getState().open('createVisit', options);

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
