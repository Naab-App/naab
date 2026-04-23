import { useCallback, useEffect, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  type EditClinicNameFormSchema,
  createEditClinicNameSchema
} from '@/schemas/pages/_app/settings/edit-clinic-name-dialog';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { handleApiError } from '@/utils/common/handle-api-error';

interface EditClinicNameDialogPropsHook {
  currentName: string;
}

export function useEditClinicNameDialog(
  props:EditClinicNameDialogPropsHook
) {
  const { currentName } = props;
  const { t } = useTranslation();
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
  const updateClinic = useMutation(convexApi.settings.updateClinicProfile);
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
    if (!activeClinic?.id) {
      return;
    }
    closeDialog();
    void (async () => {
      try {
        await updateClinic({
          clinicId: activeClinic.id,
          name: values.name
        });
        void toast.success(t('settings.clinic.editNameDialog.success'));
      } catch (error) {
        handleApiError(error);
      }
    })();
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
