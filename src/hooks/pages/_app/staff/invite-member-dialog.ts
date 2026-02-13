import { useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  createInviteMemberFormSchema,
  INVITABLE_STAFF_ROLES,
  type InviteMemberDialogFormSchema,
  isValidEmail,
  isValidInvitationCode
} from '@/schemas/pages/_app/staff/invite-member-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseInviteMemberDialogHook = ReturnType<
  typeof useInviteMemberDialog
>;

export function useInviteMemberDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccessClosing, setIsSuccessClosing] = useState(false);
  const teamMemberLimit = useSubscriptionLimit('teamMembers');
  const isLimitReached = !teamMemberLimit.allowed;

  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic();
  const inviteMutation = api.clinics.hooks.useInviteClinicMember();
  const inviteByCodeMutation = api.clinics.hooks.useInviteByCode();

  const formSchema = useMemo(() => createInviteMemberFormSchema(t), [t]);

  const form = useForm<InviteMemberDialogFormSchema>({
    defaultValues: {
      emailOrCode: '',
      role: 'dentist'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const openDialog = () => {
    form.reset();
    setIsSuccessClosing(false);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
  };

  const onSubmit = form.handleSubmit((values) => {
    if (!activeClinic?.id) {
      toast.error(t('errors.noOrganizationSelected'));
      return;
    }

    const inputValue = values.emailOrCode.trim();
    const isEmail = isValidEmail(inputValue);
    const isCode = isValidInvitationCode(inputValue);

    setIsOpen(false);

    const callbacks = {
      onSuccess: () =>
        toast.success(t('staff.inviteMemberDialog.invitationSent')),
      onError: (error: Error) => handleApiError(error)
    };

    if (isEmail) {
      inviteMutation.mutate(
        {
          email: inputValue,
          role: values.role,
          organizationId: activeClinic.id,
          teamId: activeClinic.id
        },
        callbacks
      );
    } else if (isCode) {
      inviteByCodeMutation.mutate(
        {
          invitationCode: inputValue.toUpperCase(),
          role: values.role,
          organizationId: activeClinic.id,
          teamId: activeClinic.id
        },
        callbacks
      );
    }
  });

  const isSubmitting =
    inviteMutation.isPending ||
    inviteByCodeMutation.isPending ||
    isSuccessClosing;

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
