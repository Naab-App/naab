import { useEffect, useMemo } from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { handleError } from '@/lib/errors';
import {
  type EditClinicNameFormSchema,
  createEditClinicNameSchema
} from '@/schemas/pages/_app/settings/edit-clinic-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAppForm } from '@/hooks/common/app-form';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';

interface EditClinicNameDialogPropsHook {
  currentName: string;
}

export function useEditClinicNameDialog(props: EditClinicNameDialogPropsHook) {
  const { currentName } = props;
  const { t } = useTranslation();
  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const updateClinic = clinicHooks.useUpdateClinic();
  const dialogOpenState = useDialogOpenState();

  const schema = useMemo(() => createEditClinicNameSchema(t), [t]);

  const form = useAppForm<EditClinicNameFormSchema>({
    defaultValues: { name: currentName },
    resolver: zodResolver(schema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (dialogOpenState.isOpen) {
      form.reset({ name: currentName });
    }
  }, [dialogOpenState.isOpen, currentName, form]);

  const onSubmit = form.handleSubmit((values) => {
    if (!activeClinic?.id) {
      return;
    }
    dialogOpenState.closeDialog();
    void (async () => {
      try {
        await updateClinic.mutateAsync({
          clinicId: activeClinic.id,
          body: { name: values.name }
        });
        void toast.success(t('settings.clinic.editNameDialog.success'));
      } catch (error) {
        handleError(error);
      }
    })();
  });

  const handleClose = dialogOpenState.closeDialog;

  return {
    ...dialogOpenState,
    form,
    onSubmit,
    handleClose
  };
}
