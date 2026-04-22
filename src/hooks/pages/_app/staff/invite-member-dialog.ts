import { useCallback, useMemo, useState } from 'react';
import {
  api as convexApi,
  type ConvexClinicRole
} from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  INVITABLE_STAFF_ROLES,
  type InvitableStaffRole,
  type InviteMemberDialogFormSchema,
  createInviteMemberFormSchema
} from '@/schemas/pages/_app/staff/invite-member-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscriptionLimit } from '@/hooks/common/subscription-limit';
import { useMutation, useQuery } from 'convex/react';

export interface InvitableRoleOption {
  id: string;
  /** Canonical name from the BE (`admin`, `dentist`, ...); used for i18n. */
  name: string;
  /** True for roles in `INVITABLE_STAFF_ROLES`; custom roles get `false`. */
  isSystem: boolean;
}

export type UseInviteMemberDialogHook = ReturnType<
  typeof useInviteMemberDialog
>;

const INVITABLE_ROLE_ORDER = new Map<string, number>(
  INVITABLE_STAFF_ROLES.map((role, index) => [role, index])
);

/**
 * Turn the clinic's raw role list into dialog-ready options:
 * - Drop `owner` (ownership transfer is a separate flow, BE also rejects it).
 * - Drop `patient` (patients aren't staff).
 * - Sort system roles in their canonical order; append custom roles after.
 */
function buildInvitableRoleOptions(
  roles: ConvexClinicRole[] | undefined
): InvitableRoleOption[] {
  if (!roles) {
    return [];
  }

  const filtered = roles.filter(
    (role) => role.name !== 'owner' && role.name !== 'patient'
  );

  return filtered
    .map((role) => ({
      id: role._id,
      name: role.name,
      isSystem: INVITABLE_ROLE_ORDER.has(role.name as InvitableStaffRole)
    }))
    .sort((a, b) => {
      const aIndex =
        INVITABLE_ROLE_ORDER.get(a.name) ?? Number.MAX_SAFE_INTEGER;
      const bIndex =
        INVITABLE_ROLE_ORDER.get(b.name) ?? Number.MAX_SAFE_INTEGER;
      if (aIndex !== bIndex) {
        return aIndex - bIndex;
      }

      return a.name.localeCompare(b.name);
    });
}

export function useInviteMemberDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSuccessClosing, setIsSuccessClosing] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const teamMemberLimit = useSubscriptionLimit('teamMembers');
  const isLimitReached = !teamMemberLimit.allowed;
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const currentUser = useQuery(
    convexApi.users.getCurrentUser,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const inviteMember = useMutation(convexApi.clinicMembers.invite);
  const roles = useQuery(
    convexApi.roles.listForClinic,
    convexAuthedQuerySkip || !activeClinic?.id
      ? 'skip'
      : { clinicId: activeClinic.id }
  );
  const userEmail = currentUser?.email ?? undefined;

  const activeClinicId = activeClinic?.id ?? null;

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
    resetForm({ email: '', roleId: defaultRoleId });
    setIsSuccessClosing(false);
    setIsOpen(true);
  }, [defaultRoleId, resetForm]);

  const closeDialog = () => {
    setIsOpen(false);
    setIsSuccessClosing(false);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!activeClinicId) {
      toast.error(t('errors.noOrganizationSelected'));

      return;
    }

    try {
      setIsMutating(true);
      await inviteMember({
        clinicId: activeClinicId,
        email: values.email.trim(),
        roleId: values.roleId
      });

      setIsSuccessClosing(true);
      setIsOpen(false);
      toast.success(t('staff.inviteMemberDialog.invitationSent'));
    } catch (error) {
      handleConvexError(error, { form });
    } finally {
      setIsMutating(false);
    }
  });

  const isSubmitting = isMutating || isSuccessClosing;
  const isLoadingRoles =
    !convexAuthedQuerySkip && Boolean(activeClinicId) && roles === undefined;

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting,
    isMutating,
    isLoadingRoles,
    teamMemberLimit,
    isLimitReached,
    invitableRoles
  };
}
