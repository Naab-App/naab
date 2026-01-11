import { useCallback } from 'react';

import { useTranslation } from 'react-i18next';

import { toastManager } from '@/components/ui/toast';

type ToastSuccessKey =
  | 'patientCreated'
  | 'patientUpdated'
  | 'patientDeleted'
  | 'dentistCreated'
  | 'dentistUpdated'
  | 'dentistDeleted'
  | 'appointmentCreated'
  | 'appointmentUpdated'
  | 'appointmentDeleted'
  | 'treatmentPlanCreated'
  | 'treatmentPlanUpdated'
  | 'treatmentPlanDeleted'
  | 'procedureAdded'
  | 'procedureUpdated'
  | 'procedureDeleted'
  | 'invoiceCreated'
  | 'invoiceUpdated'
  | 'invoiceCancelled'
  | 'paymentAdded'
  | 'paymentDeleted'
  | 'branchCreated'
  | 'branchUpdated'
  | 'branchDeleted'
  | 'clinicCreated'
  | 'clinicUpdated'
  | 'clinicDeleted'
  | 'invitationSent'
  | 'invitationCancelled'
  | 'invitationAccepted'
  | 'invitationRejected'
  | 'memberRemoved'
  | 'roleUpdated'
  | 'profileUpdated'
  | 'passwordChanged'
  | 'emailChanged'
  | 'settingsSaved'
  | 'copied';

type ToastErrorKey =
  | 'generic'
  | 'networkError'
  | 'saveFailed'
  | 'deleteFailed'
  | 'loadFailed'
  | 'unauthorized'
  | 'noDoctorsWarning';

export function useToast() {
  const { t } = useTranslation();

  const success = useCallback(
    (key: ToastSuccessKey | string, customMessage?: string) => {
      const message =
        customMessage ?? t(`toast.success.${key}`, { defaultValue: key });
      toastManager.add({
        title: message,
        type: 'success'
      });
    },
    [t]
  );

  const error = useCallback(
    (key: ToastErrorKey | string = 'generic', customMessage?: string) => {
      const message =
        customMessage ?? t(`toast.error.${key}`, { defaultValue: key });
      toastManager.add({
        title: message,
        type: 'error'
      });
    },
    [t]
  );

  const info = useCallback((message: string) => {
    toastManager.add({
      title: message,
      type: 'info'
    });
  }, []);

  const warning = useCallback((message: string) => {
    toastManager.add({
      title: message,
      type: 'warning'
    });
  }, []);

  const loading = useCallback((message: string) => {
    return toastManager.add({
      title: message,
      type: 'loading'
    });
  }, []);

  const dismiss = useCallback((_id: string) => {
    // Note: Base UI toast manager doesn't expose a remove method
    // Toasts auto-dismiss based on timeout
  }, []);

  return {
    success,
    error,
    info,
    warning,
    loading,
    dismiss
  };
}
