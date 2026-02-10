import { useCallback, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';

interface TogglePatientData {
  id: string;
  name: string;
  isActive: boolean;
}

export type UseTogglePatientStatusDialogHook = ReturnType<
  typeof useTogglePatientStatusDialog
>;

export function useTogglePatientStatusDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] =
    useState<TogglePatientData | null>(null);

  const isDeactivating = selectedPatient?.isActive ?? true;

  const archivePatientMutation = api.patients.hooks.useDeletePatient({
    onSuccess: () => {
      const messageKey = isDeactivating
        ? 'patients.deactivate.success'
        : 'patients.activate.success';
      toast.success(t(messageKey));
      closeDialog(true);
    },
    onError: () => {
      const messageKey = isDeactivating
        ? 'patients.deactivate.error'
        : 'patients.activate.error';
      toast.error(t(messageKey));
    },
    onSettled: () => void 0
  });
  const restorePatientMutation = api.patients.hooks.useRestorePatient({
    onSuccess: () => {
      const messageKey = isDeactivating
        ? 'patients.deactivate.success'
        : 'patients.activate.success';
      toast.success(t(messageKey));
      closeDialog(true);
    },
    onError: () => {
      const messageKey = isDeactivating
        ? 'patients.deactivate.error'
        : 'patients.activate.error';
      toast.error(t(messageKey));
    },
    onSettled: () => void 0
  });

  const openDialog = useCallback((patient: TogglePatientData) => {
    setSelectedPatient(patient);
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(
    (force = false) => {
      if (
        !force &&
        (archivePatientMutation.isPending || restorePatientMutation.isPending)
      ) {
        return;
      }
      setIsOpen(false);
      setTimeout(() => {
        setSelectedPatient(null);
      }, 300);
    },
    [archivePatientMutation.isPending, restorePatientMutation.isPending]
  );

  const confirmToggle = useCallback(() => {
    if (!selectedPatient) {
      return;
    }
    if (selectedPatient.isActive) {
      archivePatientMutation.mutate(selectedPatient.id);
      return;
    }

    restorePatientMutation.mutate(selectedPatient.id);
  }, [selectedPatient, archivePatientMutation, restorePatientMutation]);

  return {
    isOpen,
    isLoading:
      archivePatientMutation.isPending || restorePatientMutation.isPending,
    isDeactivating,
    patientName: selectedPatient?.name ?? '',
    openDialog,
    closeDialog,
    confirmToggle
  };
}
