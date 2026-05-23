import { useCallback, useMemo, useState } from 'react';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { handleError } from '@/lib/errors';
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
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useForm<EditDentistDialogFormSchema>({
    defaultValues: EDIT_DENTIST_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });
  const updateDentist = dentistsHooks.useUpdateDentist();

  const openDialog = useCallback(
    (dentist: EditDentistData) => {
      setSelectedDentist(dentist);
      form.reset({
        commissionRate: dentist.commissionRate,
        color: dentist.color
      });
      dialogOpenState.openDialog();
    },
    [dialogOpenState, form]
  );

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedDentist) return;

    dialogOpenState.closeDialog();

    const commissionRate = values.commissionRate ?? 0;
    const hasCommissionChange =
      commissionRate !== selectedDentist.commissionRate;
    const hasColorChange = values.color !== selectedDentist.color;

    if (!hasCommissionChange && !hasColorChange) {
      return;
    }

    try {
      await updateDentist.mutateAsync({
        dentistId: selectedDentist.dentistId,
        body: {
          ...(hasCommissionChange ? { commissionRate } : {}),
          ...(hasColorChange ? { color: values.color } : {})
        }
      });
      toast.success(t('dentists.editDentistDialog.updateSuccess'));
    } catch (error) {
      handleError(error);
    }
  });

  return {
    isOpen: dialogOpenState.isOpen,
    openDialog,
    closeDialog: dialogOpenState.closeDialog,
    form,
    onSubmit,
    selectedDentist
  };
}
