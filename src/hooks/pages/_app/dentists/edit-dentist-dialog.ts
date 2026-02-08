import { useEffect, useMemo, useState } from 'react';

import { api } from '@/api';
import {
  type EditDentistDialogFormSchema,
  createEditDentistFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type UseEditDentistDialogHook = ReturnType<typeof useEditDentistDialog>;

export interface EditDentistData {
  dentistId: string;
  userId: string;
  name: string;
  email: string;
  image?: string;
  commissionRate: number;
  color: string;
}

export function useEditDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] =
    useState<EditDentistData | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { hasPermission } = usePermissions();
  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);
  const canDeleteDentist = hasPermission(PERMISSIONS.DENTISTS_DELETE);
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: {
      commissionRate: 0,
      color: '#4f46e5'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const updateDentistMutation = api.dentists.hooks.useUpdateDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.updateSuccess'));
    }
  });
  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.deleteSuccess'));
      closeDialog();
    }
  });
  useEffect(() => {
    if (selectedDentist) {
      form.reset({
        commissionRate: selectedDentist.commissionRate ?? 0,
        color: selectedDentist.color
      });
    }
  }, [selectedDentist, form]);
  const openDialog = (dentist: EditDentistData) => {
    if (!canUpdateDentist) {
      toast.error(t('dentists.editDentistDialog.ownerOnly'));
      return;
    }
    setSelectedDentist(dentist);
    setIsOpen(true);
  };
  const closeDialog = () => {
    setIsOpen(false);
    setShowDeleteConfirm(false);
    setTimeout(() => {
      setSelectedDentist(null);
      form.reset({ commissionRate: 0, color: '#4f46e5' });
    }, 300);
  };
  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedDentist) return;
    try {
      const commissionRate = values.commissionRate ?? 0;
      const color = values.color;
      const hasCommissionChange =
        commissionRate !== selectedDentist.commissionRate;
      const hasColorChange = color !== selectedDentist.color;
      if (hasCommissionChange || hasColorChange) {
        await updateDentistMutation.mutateAsync({
          dentistId: selectedDentist.dentistId,
          body: {
            ...(hasCommissionChange ? { commissionRate } : {}),
            ...(hasColorChange ? { color } : {})
          }
        });
      }
      closeDialog();
    } catch (error) {
      handleFormApiError(error, form);
    }
  });
  const handleDelete = async () => {
    if (!selectedDentist) return;
    try {
      await deleteDentistMutation.mutateAsync(selectedDentist.dentistId);
    } catch (error) {
      handleFormApiError(error, form);
    }
  };
  const openDeleteConfirm = () => setShowDeleteConfirm(true);
  const closeDeleteConfirm = () => setShowDeleteConfirm(false);
  const isSubmitting =
    updateDentistMutation.isPending || deleteDentistMutation.isPending;
  return {
    isOpen,
    canUpdateDentist,
    canDeleteDentist,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete
  };
}
