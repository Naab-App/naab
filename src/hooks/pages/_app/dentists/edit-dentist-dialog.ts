import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { usePermissions } from '@/hooks/common/use-permissions';
import { handleApiError } from '@/utils/common/handle-api-error';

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

const EDIT_DENTIST_DEFAULT_VALUES: EditDentistDialogFormSchema = {
  commissionRate: 0,
  color: '#4f46e5'
};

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
  const clearSelectedDentistTimeoutRef =
    useRef<ReturnType<typeof setTimeout>>(undefined);
  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: EDIT_DENTIST_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const { reset } = form;
  const updateDentistMutation = api.dentists.hooks.useUpdateDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.updateSuccess'));
    },
    onError: (error) => {
      handleApiError(error);
    }
  });
  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('dentists.editDentistDialog.deleteSuccess'));
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  useEffect(() => {
    return () => {
      if (clearSelectedDentistTimeoutRef.current) {
        clearTimeout(clearSelectedDentistTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedDentist) {
      reset({
        commissionRate: selectedDentist.commissionRate ?? 0,
        color: selectedDentist.color
      });
    }
  }, [selectedDentist, reset]);

  const openDialog = useCallback(
    (dentist: EditDentistData) => {
      if (!canUpdateDentist) {
        toast.error(t('dentists.editDentistDialog.ownerOnly'));

        return;
      }
      setSelectedDentist(dentist);
      setIsOpen(true);
    },
    [canUpdateDentist, t]
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    setShowDeleteConfirm(false);

    if (clearSelectedDentistTimeoutRef.current) {
      clearTimeout(clearSelectedDentistTimeoutRef.current);
    }

    clearSelectedDentistTimeoutRef.current = setTimeout(() => {
      setSelectedDentist(null);
      reset(EDIT_DENTIST_DEFAULT_VALUES);
    }, 300);
  }, [reset]);

  const handleSubmitValues = useCallback(
    (values: EditDentistDialogFormSchema) => {
      if (!selectedDentist) return;
      const commissionRate = values.commissionRate ?? 0;
      const color = values.color;
      const hasCommissionChange =
        commissionRate !== selectedDentist.commissionRate;
      const hasColorChange = color !== selectedDentist.color;

      if (hasCommissionChange || hasColorChange) {
        updateDentistMutation.mutate({
          dentistId: selectedDentist.dentistId,
          body: {
            ...(hasCommissionChange ? { commissionRate } : {}),
            ...(hasColorChange ? { color } : {})
          }
        });
      }

      closeDialog();
    },
    [closeDialog, selectedDentist, updateDentistMutation]
  );

  const onSubmit = useCallback(
    () => form.handleSubmit(handleSubmitValues),
    [form, handleSubmitValues]
  );

  const handleDelete = useCallback(() => {
    if (!selectedDentist) return;

    deleteDentistMutation.mutate(selectedDentist.dentistId);
    closeDialog();
  }, [closeDialog, deleteDentistMutation, selectedDentist]);

  const openDeleteConfirm = useCallback(() => setShowDeleteConfirm(true), []);
  const closeDeleteConfirm = useCallback(() => setShowDeleteConfirm(false), []);
  const isSubmitting =
    updateDentistMutation.isPending || deleteDentistMutation.isPending;
  const isEnterDisabled = useMemo(() => isSubmitting, [isSubmitting]);

  return {
    isOpen,
    canUpdateDentist,
    canDeleteDentist,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    isEnterDisabled,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete
  };
}
