import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import {
  INVITABLE_STAFF_ROLES,
  type InviteMemberDialogFormSchema,
  STAFF_ROLE_TO_AUTH_ROLE,
  createInviteMemberFormSchema,
  isValidEmail,
  isValidInvitationCode
} from '@/schemas/pages/_app/staff/invite-member-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSession } from '@/hooks/common/use-session';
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
  const session = useSession();
  const userEmail = session.data?.user?.email;

  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic();
  const inviteMutation = api.clinics.hooks.useInviteClinicMember();
  const inviteByCodeMutation = api.clinics.hooks.useInviteByCode();

  const formSchema = useMemo(
    () => createInviteMemberFormSchema(t, userEmail ?? undefined),
    [t, userEmail]
  );

  const form = useForm<InviteMemberDialogFormSchema>({
    defaultValues: {
      emailOrCode: '',
      role: 'dentist'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const resetForm = form.reset;
  const openDialog = useCallback(() => {
    resetForm();
    setIsSuccessClosing(false);
    setIsOpen(true);
  }, [resetForm]);

  const closeDialog = () => {
    setIsOpen(false);
    setIsSuccessClosing(false);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors('emailOrCode');

    if (!activeClinic?.id) {
      toast.error(t('errors.noOrganizationSelected'));

      return;
    }

    const inputValue = values.emailOrCode.trim();
    const isEmail = isValidEmail(inputValue);
    const isCode = isValidInvitationCode(inputValue);

    try {
      if (isEmail) {
        const authRole = STAFF_ROLE_TO_AUTH_ROLE[values.role];
        await inviteMutation.mutateAsync({
          email: inputValue,
          role: authRole,
          intendedRole: values.role,
          organizationId: activeClinic.id,
          teamId: activeClinic.id
        });
      } else if (isCode) {
        await inviteByCodeMutation.mutateAsync({
          invitationCode: inputValue.toUpperCase(),
          role: values.role,
          organizationId: activeClinic.id,
          teamId: activeClinic.id
        });
      }

      setIsSuccessClosing(true);
      setIsOpen(false);
      toast.success(t('staff.inviteMemberDialog.invitationSent'));
    } catch (error) {
      handleFormApiError(error, form, {
        email: 'emailOrCode',
        invitationCode: 'emailOrCode'
      });
    }
  });

  const isMutating = inviteMutation.isPending || inviteByCodeMutation.isPending;
  const isSubmitting = isMutating || isSuccessClosing;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    isMutating,
    teamMemberLimit,
    isLimitReached,
    invitableRoles: INVITABLE_STAFF_ROLES
  };
}
