import { useCallback, useMemo, useState } from 'react';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import type { UpdateDentistRequest } from '@/lib/convex/data/dentists/types';
import { handleError } from '@/lib/errors';
import {
  type EditDentistDialogFormSchema,
  createEditDentistFormSchema
} from '@/schemas/pages/_app/dentists/edit-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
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
  const formSchema = useMemo(() => createEditDentistFormSchema(t), [t]);
  const form = useAppForm<EditDentistDialogFormSchema>({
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
        commissionRate: dentist.commissionRate ?? 0,
        color: dentist.color
      });
      dialogOpenState.openDialog();
    },
    [dialogOpenState.openDialog, form]
  );

  const onSubmit = form.handleSubmit((values) => {
    if (!selectedDentist) {
      return;
    }

    const commissionRate = values.commissionRate ?? 0;
    const body: UpdateDentistRequest = {};

    if (commissionRate !== selectedDentist.commissionRate) {
      body.commissionRate = commissionRate;
    }
    if (values.color !== selectedDentist.color) {
      body.color = values.color;
    }

    dialogOpenState.closeDialog();

    if (Object.keys(body).length === 0) {
      return;
    }

    updateDentist.mutate(
      {
        dentistId: selectedDentist.dentistId,
        body
      },
      {
        onSuccess: () => {
          toast.success(t('dentists.editDentistDialog.updateSuccess'));
        },
        onError: (error) => {
          handleError(error);
        }
      }
    );
  });

  return {
    ...dialogOpenState,
    openDialog,
    form,
    onSubmit,
    selectedDentist
  };
}
