import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';

interface DeletePatientDialogData {
  id: string;
  name: string;
}

export type UseDeletePatientDialogHook = ReturnType<
  typeof useDeletePatientDialog
>;

export function useDeletePatientDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] =
    useState<DeletePatientDialogData | null>(null);

  const deletePatientMutation = api.patients.hooks.useDeletePatient({
    onSuccess: () => {
      toast.success(t('patientDetail.deleteSuccess'));
      closeDialog(true);
    },
    onError: () => {
      toast.error(t('errors.default'));
    }
  });

  const openDialog = (patient: DeletePatientDialogData) => {
    setSelectedPatient(patient);
    setIsOpen(true);
  };

  const closeDialog = (force = false) => {
    if (!force && deletePatientMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setTimeout(() => {
      setSelectedPatient(null);
    }, 300);
  };

  const confirmDelete = () => {
    if (!selectedPatient) {
      return;
    }
    deletePatientMutation.mutate(selectedPatient.id);
  };

  return {
    isOpen,
    isDeleting: deletePatientMutation.isPending,
    patientName: selectedPatient?.name ?? '',
    openDialog,
    closeDialog,
    confirmDelete
  };
}
