import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/convex/live-data';
import {
  type EditClinicNameFormSchema,
  createEditClinicNameSchema
} from '@/schemas/pages/_app/settings/edit-clinic-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { handleApiError } from '@/utils/common/handle-api-error';

interface UseEditClinicNameDialogOptions {
  currentName: string;
}

export function useEditClinicNameDialog(
  options: UseEditClinicNameDialogOptions
) {
  const { currentName } = options;
  const { t } = useTranslation();
  const updateClinicMutation = api.clinics.hooks.useUpdateClinic();
  const [isOpen, setIsOpen] = useState(false);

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

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    closeDialog();
    updateClinicMutation.mutate(
      { data: { name: values.name } },
      {
        onSuccess: () => {
          void toast.success(t('settings.clinic.editNameDialog.success'));
        },
        onError: (error) => handleApiError(error)
      }
    );
  });

  const handleClose = closeDialog;

  return {
    isOpen,
    form,
    openDialog,
    closeDialog,
    onSubmit,
    handleClose
  };
}
