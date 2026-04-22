import { useCallback, useEffect, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type EditDentistDialogFormSchema,
  createEditDentistFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from 'convex/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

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
  const canUpdateDentist = true;
  const canDeleteDentist = true;
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: EDIT_DENTIST_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const { reset } = form;
  const updateDentist = useMutation(convexApi.dentists.update);
  const deleteDentist = useMutation(convexApi.dentists.remove);

  useEffect(() => {
    if (selectedDentist) {
      reset({
        commissionRate: selectedDentist.commissionRate ?? 0,
        color: selectedDentist.color
      });
    }
  }, [selectedDentist, reset]);

  const openDialog = useCallback((dentist: EditDentistData) => {
    setShowDeleteConfirm(false);
    setSelectedDentist(dentist);
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSubmitValues = useCallback(
    async (values: EditDentistDialogFormSchema) => {
      if (!selectedDentist) return;
      const commissionRate = values.commissionRate ?? 0;
      const color = values.color;
      const hasCommissionChange =
        commissionRate !== selectedDentist.commissionRate;
      const hasColorChange = color !== selectedDentist.color;

      if (hasCommissionChange || hasColorChange) {
        try {
          await updateDentist({
            dentistId: selectedDentist.dentistId,
            ...(hasCommissionChange ? { commissionRate } : {}),
            ...(hasColorChange ? { color } : {})
          });
          toast.success(t('dentists.editDentistDialog.updateSuccess'));
        } catch (error) {
          handleConvexError(error);
        }
      }

      closeDialog();
    },
    [closeDialog, selectedDentist, t, updateDentist]
  );

  const onSubmit = form.handleSubmit(handleSubmitValues);

  const handleDelete = useCallback(() => {
    if (!selectedDentist) return;

    void (async () => {
      try {
        await deleteDentist({ dentistId: selectedDentist.dentistId });
        toast.success(t('dentists.editDentistDialog.deleteSuccess'));
      } catch (error) {
        handleConvexError(error);
      } finally {
        closeDialog();
      }
    })();
  }, [closeDialog, deleteDentist, selectedDentist, t]);

  const openDeleteConfirm = useCallback(() => setShowDeleteConfirm(true), []);
  const closeDeleteConfirm = useCallback(() => setShowDeleteConfirm(false), []);

  return {
    isOpen,
    canUpdateDentist,
    canDeleteDentist,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete
  };
}
