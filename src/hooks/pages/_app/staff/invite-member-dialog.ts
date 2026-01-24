import { useMemo, useState } from 'react';

import { clinics } from '@/api/clinics';
import {
  INVITABLE_STAFF_ROLES,
  type InviteMemberDialogFormSchema,
  createInviteMemberFormSchema
} from '@/schemas/pages/_app/staff/invite-member-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type UseInviteMemberDialogHook = ReturnType<
  typeof useInviteMemberDialog
>;

export function useInviteMemberDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccessClosing, setIsSuccessClosing] = useState(false);
  const teamMemberLimit = useSubscriptionLimit('teamMembers');
  const isLimitReached = !teamMemberLimit.allowed;

  const { data: activeClinic } = clinics.useGetActiveClinic();
  const inviteMutation = clinics.useInviteClinicMember();

  const formSchema = useMemo(() => createInviteMemberFormSchema(t), [t]);

  const form = useForm<InviteMemberDialogFormSchema>({
    defaultValues: {
      email: '',
      role: 'dentist'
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
        role: values.role,
        organizationId: activeClinic.id,
        teamId: activeClinic.id
      });
      toast.success(t('staff.inviteMemberDialog.invitationSent'));
      setIsSuccessClosing(true);
      setIsOpen(false);
      setTimeout(() => {
        form.reset();
        setIsSuccessClosing(false);
      }, 300);
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  const isSubmitting = inviteMutation.isPending || isSuccessClosing;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    teamMemberLimit,
    isLimitReached,
    invitableRoles: INVITABLE_STAFF_ROLES
  };
}
