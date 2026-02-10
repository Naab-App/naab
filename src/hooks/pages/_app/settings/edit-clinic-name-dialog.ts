import { useCallback, useEffect, useMemo } from 'react';

import { useForm } from '@tanstack/react-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';

import { api } from '@/api';
import { handleFormApiError } from '@/utils/common/handle-api-error';

interface UseEditClinicNameDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentName: string;
}

const createEditClinicNameSchema = (t: (key: string) => string) =>
  z.object({
    name: z
      .string()
      .min(2, t('settings.clinic.editNameDialog.validation.minLength'))
      .max(100, t('settings.clinic.editNameDialog.validation.maxLength'))
  });

type EditClinicNameFormSchema = z.infer<
  ReturnType<typeof createEditClinicNameSchema>
>;

export type EditClinicNameDialogHook = ReturnType<
  typeof useEditClinicNameDialog
>;

export function useEditClinicNameDialog(props: UseEditClinicNameDialogProps) {
  const { isOpen, onClose, currentName } = props;
  const { t } = useTranslation();
  const updateClinicMutation = api.clinics.hooks.useUpdateClinic();

  const schema = useMemo(() => createEditClinicNameSchema(t), [t]);

  const form = useForm({
    defaultValues: { name: currentName } as EditClinicNameFormSchema,
    validators: {
      onSubmit: schema
    },
    onSubmit: async ({ value }) => {
      try {
        await updateClinicMutation.mutateAsync({ data: { name: value.name } });
        toast.success(t('settings.clinic.editNameDialog.success'));
        onClose();
      } catch (error) {
        return handleFormApiError(error);
      }
    }
  });

  useEffect(() => {
    if (isOpen) {
      form.update({
        defaultValues: { name: currentName } as EditClinicNameFormSchema
      });
      form.reset();
    }
  }, [isOpen, currentName, form]);

  const handleClose = useCallback(() => {
    if (updateClinicMutation.isPending) return;
    onClose();
  }, [updateClinicMutation.isPending, onClose]);

  return {
    form,
    isLoading: updateClinicMutation.isPending,
    handleClose
  };
}
