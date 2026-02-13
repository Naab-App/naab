import { useCallback, useEffect, useMemo } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';

import { api } from '@/api';
import { handleApiError } from '@/utils/common/handle-api-error';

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

  const form = useForm<EditClinicNameFormSchema>({
    defaultValues: { name: currentName },
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (isOpen) {
      form.reset({ name: currentName });
    }
  }, [isOpen, currentName, form]);

  const onSubmit = form.handleSubmit((values) => {
    onClose();
    updateClinicMutation.mutate(
      { data: { name: values.name } },
      {
        onSuccess: () =>
          toast.success(t('settings.clinic.editNameDialog.success')),
        onError: (error) => handleApiError(error)
      }
    );
  });

  const handleClose = useCallback(() => {
    if (updateClinicMutation.isPending) return;
    onClose();
  }, [updateClinicMutation.isPending, onClose]);

  return {
    form,
    isLoading: updateClinicMutation.isPending,
    onSubmit,
    handleClose
  };
}
