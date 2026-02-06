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
  type AddTreatmentPlanDialogOpenOptions,
  type AppointmentDetails,
  type CreateAppointmentDialogOpenOptions,
  type PaymentDialogPayload,
  type TransferAppointmentData,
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

export const useCreateAppointmentDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('createAppointment'));
  const openOptions = useDialogsStore((s) => s.getData('createAppointment'));
  const extras = useDialogsStore((s) => s.getExtras('createAppointment'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const isEditMode = extras?.isEditMode ?? false;

  const open = useCallback(
    (options?: CreateAppointmentDialogOpenOptions) => {
      openFn('createAppointment', options);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('createAppointment'), [closeFn]);

  return useMemo(
    () => ({ isOpen, openOptions, isEditMode, open, close }),
    [isOpen, openOptions, isEditMode, open, close]
  );
};

interface AppointmentValidationContext {
  canCreateAppointment?: boolean;
}

export async function openCreateAppointmentWithValidation(
  queryClient: QueryClient,
  t: TFunction,
  options?: CreateAppointmentDialogOpenOptions,
  validation?: AppointmentValidationContext
): Promise<boolean> {
  if (validation?.canCreateAppointment === false) {
    toast.error(
      t('patientDetail.createAppointmentDialog.noPermissionToast')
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
    toast.error(t('patientDetail.createAppointmentDialog.noPatientsToast'));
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
      t('patientDetail.createAppointmentDialog.noBranchesToast')
    );
    return false;
  }

  const cachedUsage = queryClient.getQueryData<SubscriptionUsageResponse>(
    subscriptionsKeys.usage
  );

  if (cachedUsage) {
    const appointmentUsage = cachedUsage.appointmentsThisMonth;
    if (
      appointmentUsage &&
      !appointmentUsage.unlimited &&
      appointmentUsage.remaining <= 0
    ) {
      toast.error(
        t('subscriptionLimits.appointments', {
          used: appointmentUsage.used,
          limit: appointmentUsage.limit
        })
      );
      return false;
    }
  }

  useDialogsStore.getState().open('createAppointment', options);
  return true;
}

export const useAppointmentDetailsDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('appointmentDetails'));
  const appointment = useDialogsStore((s) => s.getData('appointmentDetails'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (appointmentData: AppointmentDetails) => {
      openFn('appointmentDetails', appointmentData);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('appointmentDetails'), [closeFn]);

  return useMemo(
    () => ({ isOpen, appointment, open, close }),
    [isOpen, appointment, open, close]
  );
};

export const useAddTreatmentPlanDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('addTreatmentPlan'));
  const openOptions = useDialogsStore((s) => s.getData('addTreatmentPlan'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (options?: AddTreatmentPlanDialogOpenOptions) => {
      openFn('addTreatmentPlan', options);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('addTreatmentPlan'), [closeFn]);

  return useMemo(
    () => ({ isOpen, openOptions, open, close }),
    [isOpen, openOptions, open, close]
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
  const appointmentDetails = extras?.appointmentDetails ?? null;

  const open = useCallback(
    (payload: PaymentDialogPayload) => {
      openFn('payment', payload);
    },
    [openFn]
  );

  const openFromAppointmentDetails = useCallback(
    (
      appointment: AppointmentDetails,
      invoiceData: PaymentDialogPayload['invoice']
    ) => {
      openFn('payment', {
        invoice: invoiceData,
        source: 'appointments',
        appointmentDetails: appointment,
        defaultStep: 0
      });
    },
    [openFn]
  );

  const setAppointmentDetails = useCallback(
    (appointment: AppointmentDetails) => {
      setExtrasFn('payment', { appointmentDetails: appointment });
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
      appointmentDetails,
      open,
      openFromAppointmentDetails,
      setAppointmentDetails,
      close
    }),
    [
      isOpen,
      invoice,
      defaultStep,
      source,
      appointmentDetails,
      open,
      openFromAppointmentDetails,
      setAppointmentDetails,
      close
    ]
  );
};

export const useNavigateToAppointmentDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('navigateToAppointment'));
  const event = useDialogsStore((s) => s.getData('navigateToAppointment'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);

  const open = useCallback(
    (eventData: CalendarEvent) => {
      openFn('navigateToAppointment', eventData);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('navigateToAppointment'), [closeFn]);

  return useMemo(
    () => ({ isOpen, event, open, close }),
    [isOpen, event, open, close]
  );
};

export const useTransferAppointmentDialog = () => {
  const isOpen = useDialogsStore((s) => s.isOpen('transferAppointment'));
  const transferData = useDialogsStore((s) => s.getData('transferAppointment'));
  const extras = useDialogsStore((s) => s.getExtras('transferAppointment'));
  const openFn = useDialogsStore((s) => s.open);
  const closeFn = useDialogsStore((s) => s.close);
  const setExtrasFn = useDialogsStore((s) => s.setExtras);

  const isTransferring = extras?.isTransferring ?? false;

  const open = useCallback(
    (data: TransferAppointmentData) => {
      openFn('transferAppointment', data);
    },
    [openFn]
  );

  const close = useCallback(() => closeFn('transferAppointment'), [closeFn]);

  const setIsTransferring = useCallback(
    (transferring: boolean) => {
      setExtrasFn('transferAppointment', { isTransferring: transferring });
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
