import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';

interface DeleteDentistDialogData {
  id: string;
  name: string;
}

export type UseDeleteDentistDialogHook = ReturnType<
  typeof useDeleteDentistDialog
>;

export function useDeleteDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] =
    useState<DeleteDentistDialogData | null>(null);

  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('dentists.deleteDialog.success'));
      closeDialog(true);
    },
    onError: () => {
      toast.error(t('dentists.deleteDialog.error'));
    },
    onSettled: () => void 0
  });

  const openDialog = (dentist: DeleteDentistDialogData) => {
    setSelectedDentist(dentist);
    setIsOpen(true);
  };

  const closeDialog = (force = false) => {
    if (!force && deleteDentistMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setTimeout(() => {
      setSelectedDentist(null);
    }, 300);
  };

  const confirmDelete = () => {
    if (!selectedDentist) {
      return;
    }
    deleteDentistMutation.mutate(selectedDentist.id);
  };

  return {
    isOpen,
    isDeleting: deleteDentistMutation.isPending,
    dentistName: selectedDentist?.name ?? '',
    openDialog,
    closeDialog,
    confirmDelete
  };
}
