import { useMemo, useState } from 'react';

import { clinics } from '@/api/clinics';
import {
  type InviteDentistDialogFormSchema,
  createInviteDentistFormSchema
} from '@/schemas/pages/_app/dentists/add-dentist-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type UseAddDentistDialogHook = ReturnType<typeof useAddDentistDialog>;

export function useAddDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const { data: activeClinic } = clinics.useGetActiveClinic();
  const inviteMutation = clinics.useInviteClinicMember();

  const formSchema = useMemo(() => createInviteDentistFormSchema(t), [t]);

  const form = useForm<InviteDentistDialogFormSchema>({
    defaultValues: {
      email: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    setTimeout(() => form.reset(), 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!activeClinic?.id) {
      toast.error(t('errors.noOrganizationSelected'));
      return;
    }

    try {
      await inviteMutation.mutateAsync({
        email: values.email,
        role: 'member',
        organizationId: activeClinic.id,
        teamId: activeClinic.id
      });
      toast.success(t('dentists.addDentistDialog.invitationSent'));
      setIsOpen(false);
      setTimeout(() => form.reset(), 300);
    } catch (error) {
      handleApiError(error);
    }
  });

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting: inviteMutation.isPending
  };
}
