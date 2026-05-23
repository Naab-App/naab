import { useCallback, useEffect, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { useQuery } from '@/lib/convex/hooks';
import { handleError } from '@/lib/errors';
import {
  type InviteMemberDialogFormSchema,
  createInviteMemberFormSchema
} from '@/schemas/pages/_app/staff/invite-member-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { buildInvitableRoleOptions } from '@/utils/pages/_app/staff/build-invitable-role-options';

export type { InvitableRoleOption } from '@/utils/pages/_app/staff/build-invitable-role-options';

export type UseInviteMemberDialogHook = ReturnType<
  typeof useInviteMemberDialog
>;

export function useInviteMemberDialog() {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const [isOpen, setIsOpen] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const currentUser = authHooks.useGetCurrentUser().data;
  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const inviteMember = staffHooks.useInviteStaffMember();
  const userEmail = currentUser?.email ?? undefined;

  const activeClinicId = activeClinic?.id ?? null;
  const canInviteStaff =
    permissions.isPermissionsReady &&
    permissions.hasAllPermission([
      PERMISSIONS.STAFF_INVITE,
      PERMISSIONS.ROLES_READ
    ]);
  const roles = useQuery(
    convexApi.roles.listForClinic,
    !activeClinic?.id || !canInviteStaff ? 'skip' : {}
  );

  const invitableRoles = useMemo(
    () => buildInvitableRoleOptions(roles),
    [roles]
  );

  const defaultRoleId = useMemo(() => {
    const dentistRole = invitableRoles.find((role) => role.name === 'dentist');

    return dentistRole?.id ?? invitableRoles[0]?.id ?? '';
  }, [invitableRoles]);

  const formSchema = useMemo(
    () => createInviteMemberFormSchema(t, userEmail ?? undefined),
    [t, userEmail]
  );

  const form = useForm<InviteMemberDialogFormSchema>({
    defaultValues: {
      email: '',
      roleId: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const resetForm = form.reset;
  const openDialog = useCallback(() => {
    if (!canInviteStaff) {
      if (permissions.isPermissionsReady) {
        toast.error(t('errors.permissionDenied'));
      }

      return;
    }

    resetForm({ email: '', roleId: defaultRoleId });
    setIsOpen(true);
  }, [
    canInviteStaff,
    defaultRoleId,
    permissions.isPermissionsReady,
    resetForm,
    t
  ]);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen || !permissions.isPermissionsReady || canInviteStaff) {
      return;
    }

    setIsOpen(false);
    toast.error(t('errors.permissionDenied'));
  }, [canInviteStaff, isOpen, permissions.isPermissionsReady, t]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (!canInviteStaff) {
      closeDialog();
      toast.error(t('errors.permissionDenied'));

      return;
    }

    if (!activeClinicId) {
      toast.error(t('errors.noOrganizationSelected'));

      return;
    }

    const role = invitableRoles.find((item) => item.id === values.roleId);
    closeDialog();
    setIsMutating(true);
    void inviteMember
      .mutateAsync({
        email: values.email.trim(),
        roleId: values.roleId,
        roleName: role?.name ?? null
      })
      .then(() => {
        toast.success(t('staff.inviteMemberDialog.invitationSent'));
      })
      .catch((error) => {
        handleError(error, { forceToast: true });
      })
      .finally(() => {
        setIsMutating(false);
      });
  });

  const isLoadingRoles = !!activeClinicId && roles === undefined;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting: isMutating,
    isMutating,
    isLoadingRoles,
    invitableRoles
  };
}
