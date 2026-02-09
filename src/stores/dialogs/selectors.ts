import { useCallback, useMemo } from 'react';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { branchesKeys } from '@/api/branches/keys';
import { getBranchesFn } from '@/api/branches/requests';
import type { BranchListResponse } from '@/api/branches/types';
import { patientsKeys } from '@/api/patients/keys';
import { getPatientsSummaryFn } from '@/api/patients/requests';
import type { PatientSummaryListResponse } from '@/api/patients/types';
import { subscriptionsKeys } from '@/api/subscriptions/keys';
import type { SubscriptionUsageResponse } from '@/api/subscriptions/types';
import type { QueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';

import {
  type VisitDetails,
  type CreateVisitDialogOpenOptions,
  type PaymentDialogPayload,
  type TransferVisitData,
  useDialogsStore
} from './store';

export const useCommandPaletteDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('commandPalette'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const toggleFn = useDialogsStore((s) => s.toggle);

  const open = useCallback(() => openFn('commandPalette'), [openFn]);
  const close = useCallback(() => closeFn('commandPalette'), [closeFn]);
  const toggle = useCallback(() => toggleFn('commandPalette'), [toggleFn]);

  return useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle]
  );
};

export const useKeyboardShortcutsDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('keyboardShortcuts'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const toggleFn = useDialogsStore((s) => s.toggle);

  const open = useCallback(() => openFn('keyboardShortcuts'), [openFn]);
  const close = useCallback(() => closeFn('keyboardShortcuts'), [closeFn]);
  const toggle = useCallback(() => toggleFn('keyboardShortcuts'), [toggleFn]);

  return useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle]
  );
};

export const useSwitchClinicDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('switchClinic'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const toggleFn = useDialogsStore((s) => s.toggle);

  const open = useCallback(() => openFn('switchClinic'), [openFn]);
  const close = useCallback(() => closeFn('switchClinic'), [closeFn]);
  const toggle = useCallback(() => toggleFn('switchClinic'), [toggleFn]);

  return useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle]
  );
};

export const useMobileSidebarDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('mobileSidebar'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const toggleFn = useDialogsStore((s) => s.toggle);

  const open = useCallback(() => openFn('mobileSidebar'), [openFn]);
  const close = useCallback(() => closeFn('mobileSidebar'), [closeFn]);
  const toggle = useCallback(() => toggleFn('mobileSidebar'), [toggleFn]);

  return useMemo(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle]
  );
};

export const useCreateVisitDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('createVisit'));
  const openOptions = useDialogsStore((s) => s.getData('createVisit'));
  const extras = useDialogsStore((s) => s.getExtras('createVisit'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const isEditMode = extras?.isEditMode ?? false;

  const open = useCallback(
    (options?: CreateVisitDialogOpenOptions) => {
      openFn('createVisit', options);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('createVisit'), [closeFn]);

  return useMemo(
    () => ({ isOpen, openOptions, isEditMode, open, close }),
    [isOpen, openOptions, isEditMode, open, close]
  );
};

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
    patientsKeys.summary({ page: 1, limit: 100 })
  );

  let hasPatients = false;

  if (cachedPatients) {
    hasPatients = cachedPatients.data.length > 0;
  } else {
    try {
      const patients = await queryClient.fetchQuery({
        queryKey: patientsKeys.summary({ page: 1, limit: 100 }),
        queryFn: () => getPatientsSummaryFn({ page: 1, limit: 100 }),
        staleTime: 1000 * 60 * 5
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
    subscriptionsKeys.usage
  );

  if (cachedUsage) {
    const visitUsage =
      cachedUsage.visitsThisMonth ?? cachedUsage.appointmentsThisMonth;
    if (
      visitUsage &&
      !visitUsage.unlimited &&
      visitUsage.remaining <= 0
    ) {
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

export const useVisitDetailsDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('visitDetails'));
  const visit = useDialogsStore((s) => s.getData('visitDetails'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (visitData: VisitDetails) => {
      openFn('visitDetails', visitData);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('visitDetails'), [closeFn]);

  return useMemo(
    () => ({ isOpen, visit, open, close }),
    [isOpen, visit, open, close]
  );
};

export const usePaymentDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('payment'));
  const payloadData = useDialogsStore((s) => s.getData('payment'));
  const extras = useDialogsStore((s) => s.getExtras('payment'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const setExtrasFn = useDialogsStore((s) => s.setExtras);

  const invoice = payloadData?.invoice ?? null;
  const defaultStep = extras?.defaultStep ?? 0;
  const source = extras?.source ?? 'sales';
  const visitDetails = extras?.visitDetails ?? null;

  const open = useCallback(
    (payload: PaymentDialogPayload) => {
      openFn('payment', payload);
    },
    [openFn]
  );

  const openFromVisitDetails = useCallback(
    (
      visit: VisitDetails,
      invoiceData: PaymentDialogPayload['invoice']
    ) => {
      openFn('payment', {
        invoice: invoiceData,
        source: 'visits',
        visitDetails: visit,
        defaultStep: 0
      });
    },
    [openFn]
  );

  const setVisitDetails = useCallback(
    (visit: VisitDetails) => {
      setExtrasFn('payment', { visitDetails: visit });
    },
    [setExtrasFn]
  );

  const close = useCallback(() => closeFn('payment'), [closeFn]);

  return useMemo(
    () => ({
      isOpen,
      invoice,
      defaultStep,
      source,
      visitDetails,
      open,
      openFromVisitDetails,
      setVisitDetails,
      close
    }),
    [
      isOpen,
      invoice,
      defaultStep,
      source,
      visitDetails,
      open,
      openFromVisitDetails,
      setVisitDetails,
      close
    ]
  );
};

export const useNavigateToVisitDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('navigateToVisit'));
  const event = useDialogsStore((s) => s.getData('navigateToVisit'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (eventData: CalendarEvent) => {
      openFn('navigateToVisit', eventData);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('navigateToVisit'), [closeFn]);

  return useMemo(
    () => ({ isOpen, event, open, close }),
    [isOpen, event, open, close]
  );
};

export const useTransferVisitDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('transferVisit'));
  const transferData = useDialogsStore((s) => s.getData('transferVisit'));
  const extras = useDialogsStore((s) => s.getExtras('transferVisit'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const setExtrasFn = useDialogsStore((s) => s.setExtras);

  const isTransferring = extras?.isTransferring ?? false;

  const open = useCallback(
    (data: TransferVisitData) => {
      openFn('transferVisit', data);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('transferVisit'), [closeFn]);

  const setIsTransferring = useCallback(
    (transferring: boolean) => {
      setExtrasFn('transferVisit', { isTransferring: transferring });
    },
    [setExtrasFn]
  );

  return useMemo(
    () => ({
      isOpen,
      transferData,
      isTransferring,
      open,
      close,
      setIsTransferring
    }),
    [isOpen, transferData, isTransferring, open, close, setIsTransferring]
  );
};

export const useDialogInfrastructure = () => {
  const registerDialog = useDialogsStore((s) => s.registerDialog);
  const unregisterDialog = useDialogsStore((s) => s.unregisterDialog);
  const hasOpenDialogs = useDialogsStore((s) => s.hasOpenDialogs);
  const closeAll = useDialogsStore((s) => s.closeAll);

  return useMemo(
    () => ({ registerDialog, unregisterDialog, hasOpenDialogs, closeAll }),
    [registerDialog, unregisterDialog, hasOpenDialogs, closeAll]
  );
};

export const useDialogSubmit = () => {
  const registerSubmit = useDialogsStore((s) => s.registerSubmit);
  const unregisterSubmit = useDialogsStore((s) => s.unregisterSubmit);
  const getTopSubmitHandler = useDialogsStore((s) => s.getTopSubmitHandler);
  const triggerTopSubmit = useDialogsStore((s) => s.triggerTopSubmit);
  const setEnterPressed = useDialogsStore((s) => s.setEnterPressed);
  const isEnterPressed = useDialogsStore((s) => s.isEnterPressed);
  const handlersSize = useDialogsStore((s) => s.submitHandlers.size);

  return useMemo(
    () => ({
      registerSubmit,
      unregisterSubmit,
      getTopSubmitHandler,
      triggerTopSubmit,
      setEnterPressed,
      isEnterPressed,
      hasHandlers: handlersSize > 0
    }),
    [
      registerSubmit,
      unregisterSubmit,
      getTopSubmitHandler,
      triggerTopSubmit,
      setEnterPressed,
      isEnterPressed,
      handlersSize
    ]
  );
};
