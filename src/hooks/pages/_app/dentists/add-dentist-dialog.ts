import { useMemo, useState } from 'react';

import { clinics } from '@/api/clinics';
import {
  type InviteDentistDialogFormSchema,
  createInviteDentistFormSchema
} from '@/schemas/pages/_app/dentists/add-dentist-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseAddDentistDialogHook = ReturnType<typeof useAddDentistDialog>;

export function useAddDentistDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccessClosing, setIsSuccessClosing] = useState(false);
  const dentistLimit = useSubscriptionLimit('dentists');
  const isLimitReached = !dentistLimit.allowed;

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
    setIsSuccessClosing(false);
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
        role: 'dentist',
        organizationId: activeClinic.id,
        teamId: activeClinic.id
      });
      toast.success(t('dentists.addDentistDialog.invitationSent'));
      // Keep loading state until dialog closes for better UX
      setIsSuccessClosing(true);
      setIsOpen(false);
      setTimeout(() => {
        form.reset();
        setIsSuccessClosing(false);
      }, 300);
    } catch (error) {
      handleApiError(error);
    }
  });

  // Combined loading state: show loading during mutation OR after success while closing
  const isSubmitting = inviteMutation.isPending || isSuccessClosing;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    dentistLimit,
    isLimitReached
  };
}
