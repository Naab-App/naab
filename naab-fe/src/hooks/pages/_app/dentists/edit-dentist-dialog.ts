import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { handleConvexError } from '@/lib/errors';
import {
  type EditDentistDialogFormSchema,
  createEditDentistFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';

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
  const dialogOpenState = useDialogOpenState();
  const [selectedDentist, setSelectedDentist] =
    useState<EditDentistData | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: EDIT_DENTIST_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const { reset } = form;
  const updateDentist = dentistsHooks.useUpdateDentist();
  const deleteDentist = dentistsHooks.useDeleteDentist();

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
      setShowDeleteConfirm(false);
      setSelectedDentist(dentist);
      dialogOpenState.openDialog();
    },
    [dialogOpenState.openDialog]
  );

  const handleSubmitValues = useCallback(
    async (values: EditDentistDialogFormSchema) => {
      if (!selectedDentist) return;
      const commissionRate = values.commissionRate ?? 0;
      const color = values.color;
      const hasCommissionChange =
        commissionRate !== selectedDentist.commissionRate;
      const hasColorChange = color !== selectedDentist.color;

      if (hasCommissionChange || hasColorChange) {
        dialogOpenState.closeDialog();
        try {
          await updateDentist.mutateAsync({
            dentistId: selectedDentist.dentistId,
            body: {
              ...(hasCommissionChange ? { commissionRate } : {}),
              ...(hasColorChange ? { color } : {})
            }
          });
          toast.success(t('dentists.editDentistDialog.updateSuccess'));
        } catch (error) {
          handleConvexError(error);
        }

        return;
      }

      dialogOpenState.closeDialog();
    },
    [dialogOpenState.closeDialog, selectedDentist, t, updateDentist]
  );

  const onSubmit = form.handleSubmit(handleSubmitValues);

  const handleDelete = useCallback(() => {
    if (!selectedDentist) return;

    void (async () => {
      try {
        await deleteDentist.mutateAsync(selectedDentist.dentistId);
        toast.success(t('dentists.editDentistDialog.deleteSuccess'));
      } catch (error) {
        handleConvexError(error);
      } finally {
        dialogOpenState.closeDialog();
      }
    })();
  }, [deleteDentist, dialogOpenState.closeDialog, selectedDentist, t]);

  const openDeleteConfirm = useCallback(() => setShowDeleteConfirm(true), []);
  const closeDeleteConfirm = useCallback(() => setShowDeleteConfirm(false), []);

  return {
    isOpen: dialogOpenState.isOpen,
    canUpdateDentist: true,
    canDeleteDentist: true,
    openDialog,
    closeDialog: dialogOpenState.closeDialog,
    form,
    onSubmit,
    selectedDentist,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    handleDelete
  };
}
