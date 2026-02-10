import { useCallback, useMemo, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { DentistListResponse } from '@/api/dentists';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import {
  createEditStaffFormSchema,
  type EditStaffDialogFormSchema,
  type StaffRole
} from '@/schemas/pages/_app/staff/edit-staff-dialog';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

export type UseEditStaffDialogHook = ReturnType<typeof useEditStaffDialog>;

export interface EditStaffData {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  image?: string;
  currentRole: StaffRole;
  isDentist: boolean;
  dentistId?: string;
}

interface UseEditStaffDialogParams {
  dentistsData: DentistListResponse | null;
}

export function useEditStaffDialog(params: UseEditStaffDialogParams) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<EditStaffData | null>(
    null
  );
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [showRemoveDentistConfirm, setShowRemoveDentistConfirm] =
    useState(false);
  const [pendingDentistRemoval, setPendingDentistRemoval] = useState(false);

  const session = useSession();
  const activeClinicQuery = api.clinics.hooks.useGetActiveClinic();
  const { hasPermission } = usePermissions();
  const dentistLimit = useSubscriptionLimit('dentists');

  const canUpdateRoles = hasPermission(PERMISSIONS.ROLES_UPDATE);
  const canCreateDentist = hasPermission(PERMISSIONS.DENTISTS_CREATE);
  const canDeleteDentist = hasPermission(PERMISSIONS.DENTISTS_DELETE);

  const formSchema = useMemo(() => createEditStaffFormSchema(t), [t]);

  const form = useForm({
    defaultValues: {
      role: 'dentist' as StaffRole
    } as EditStaffDialogFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      if (!selectedStaff) return;

      if (pendingDentistRemoval && isDentist) {
        setShowRemoveDentistConfirm(true);
        return;
      }

      try {
        if (value.role !== selectedStaff.currentRole) {
          await updateMemberRoleMutation.mutateAsync({
            role: value.role,
            memberId: selectedStaff.memberId,
            organizationId: activeClinicQuery.data?.id ?? null
          });
        }
        closeDialog();
      } catch (error) {
        return handleFormApiError(error);
      }
    }
  });

  const updateMemberRoleMutation = api.clinics.hooks.useUpdateClinicMemberRole({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.updateSuccess'));
    }
  });

  const removeClinicMemberMutation = api.clinics.hooks.useRemoveClinicMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeSuccess'));
      closeDialog();
    }
  });

  const promoteMemberMutation = api.dentists.hooks.usePromoteMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.addDentistSuccess'));
    }
  });

  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeDentistSuccess'));
      setShowRemoveDentistConfirm(false);
    }
  });

  const isDentist = useMemo(() => {
    if (!selectedStaff || !params.dentistsData?.data) return false;
    return params.dentistsData.data.some(
      (d) => d.userId === selectedStaff.userId
    );
  }, [selectedStaff, params.dentistsData]);

  const dentistId = useMemo(() => {
    if (!selectedStaff || !params.dentistsData?.data) return undefined;
    return params.dentistsData.data.find(
      (d) => d.userId === selectedStaff.userId
    )?.id;
  }, [selectedStaff, params.dentistsData]);

  const canToggleDentist = useMemo(() => {
    if (!selectedStaff) return false;
    if (selectedStaff.currentRole === 'dentist') return false;
    if (isDentist && !canDeleteDentist) return false;
    if (!isDentist && !canCreateDentist) return false;
    if (!isDentist && !dentistLimit.allowed) return false;
    return true;
  }, [
    selectedStaff,
    isDentist,
    canDeleteDentist,
    canCreateDentist,
    dentistLimit.allowed
  ]);

  const dentistToggleDisabledReason = useMemo(() => {
    if (!selectedStaff) return null;
    if (selectedStaff.currentRole === 'dentist') {
      return t('staff.editStaffDialog.dentistRoleNote');
    }
    if (!isDentist && !dentistLimit.allowed) {
      return dentistLimit.message;
    }
    return null;
  }, [selectedStaff, isDentist, dentistLimit, t]);

  const openDialog = (staff: EditStaffData) => {
    if (!canUpdateRoles) {
      toast.error(t('staff.editStaffDialog.ownerOnly'));
      return;
    }
    setSelectedStaff(staff);
    form.update({
      defaultValues: { role: staff.currentRole } as EditStaffDialogFormSchema
    });
    form.reset();
    setPendingDentistRemoval(false);
    setIsOpen(true);
  };

  const closeDialog = () => {
    setIsOpen(false);
    setShowRemoveConfirm(false);
    setShowRemoveDentistConfirm(false);
    setPendingDentistRemoval(false);
    setTimeout(() => {
      setSelectedStaff(null);
      form.update({
        defaultValues: {
          role: 'dentist' as StaffRole
        } as EditStaffDialogFormSchema
      });
      form.reset();
    }, 300);
  };

  const handleRemove = async () => {
    if (!selectedStaff) return;

    try {
      await removeClinicMemberMutation.mutateAsync({
        memberIdOrEmail: selectedStaff.email,
        organizationId: activeClinicQuery.data?.id ?? null
      });
    } catch (error) {
      handleApiError(error);
    }
  };

  const handleAddAsDentist = useCallback(async () => {
    if (!selectedStaff) return;

    try {
      await promoteMemberMutation.mutateAsync({
        memberId: selectedStaff.memberId
      });
    } catch (error) {
      handleApiError(error);
    }
  }, [promoteMemberMutation, selectedStaff]);

  const handleRemoveFromDentists = async () => {
    if (!selectedStaff || !dentistId) return;

    try {
      await deleteDentistMutation.mutateAsync(dentistId);

      const currentRole = form.getFieldValue('role');
      if (currentRole !== selectedStaff.currentRole) {
        await updateMemberRoleMutation.mutateAsync({
          role: currentRole,
          memberId: selectedStaff.memberId,
          organizationId: activeClinicQuery.data?.id ?? null
        });
      }
      closeDialog();
    } catch (error) {
      handleApiError(error);
    }
  };

  const openRemoveConfirm = () => setShowRemoveConfirm(true);
  const closeRemoveConfirm = () => setShowRemoveConfirm(false);

  const openRemoveDentistConfirm = () => setShowRemoveDentistConfirm(true);
  const closeRemoveDentistConfirm = () => setShowRemoveDentistConfirm(false);

  const isSubmitting =
    updateMemberRoleMutation.isPending ||
    removeClinicMemberMutation.isPending ||
    promoteMemberMutation.isPending ||
    deleteDentistMutation.isPending;

  const isDentistActionPending =
    promoteMemberMutation.isPending || deleteDentistMutation.isPending;

  const isCurrentUserSelected =
    selectedStaff?.userId === session.data?.user?.id;

  return {
    isOpen,
    canUpdateRoles,
    openDialog,
    closeDialog,
    form,
    isSubmitting,
    selectedStaff,
    showRemoveConfirm,
    openRemoveConfirm,
    closeRemoveConfirm,
    handleRemove,
    isCurrentUserSelected,
    isDentist,
    dentistId,
    canToggleDentist,
    dentistToggleDisabledReason,
    showRemoveDentistConfirm,
    openRemoveDentistConfirm,
    closeRemoveDentistConfirm,
    handleAddAsDentist,
    handleRemoveFromDentists,
    isDentistActionPending,
    dentistLimit
  };
}
