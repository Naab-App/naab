import { useCallback, useMemo, useState } from 'react';

import { clinics } from '@/api/clinics';
import { type DentistListResponse, dentists } from '@/api/dentists';
import {
  type EditStaffDialogFormSchema,
  type StaffRole,
  createEditStaffFormSchema
} from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { handleFormApiError } from '@/utils/common/handle-api-error';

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

  const memberRoleQuery = clinics.useGetActiveClinicMemberRole();
  const activeClinicQuery = clinics.useGetActiveClinic();
  const { hasPermission } = usePermissions();
  const dentistLimit = useSubscriptionLimit('dentists');

  const canUpdateRoles = hasPermission(PERMISSIONS.ROLES_UPDATE);
  const canCreateDentist = hasPermission(PERMISSIONS.DENTISTS_CREATE);
  const canDeleteDentist = hasPermission(PERMISSIONS.DENTISTS_DELETE);

  const formSchema = useMemo(() => createEditStaffFormSchema(t), [t]);

  const form = useForm<EditStaffDialogFormSchema>({
    defaultValues: {
      role: 'dentist'
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const updateMemberRoleMutation = clinics.useUpdateClinicMemberRole({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.updateSuccess'));
    }
  });

  const removeClinicMemberMutation = clinics.useRemoveClinicMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeSuccess'));
      closeDialog();
    }
  });

  const promoteMemberMutation = dentists.usePromoteMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.addDentistSuccess'));
    }
  });

  const deleteDentistMutation = dentists.useDeleteDentist({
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

  const _willBeDentist = isDentist && !pendingDentistRemoval;

  const openDialog = (staff: EditStaffData) => {
    if (!canUpdateRoles) {
      toast.error(t('staff.editStaffDialog.ownerOnly'));
      return;
    }
    setSelectedStaff(staff);
    form.reset({ role: staff.currentRole });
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
      form.reset({ role: 'dentist' });
    }, 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selectedStaff) return;

    if (pendingDentistRemoval && isDentist) {
      setShowRemoveDentistConfirm(true);
      return;
    }

    try {
      if (values.role !== selectedStaff.currentRole) {
        await updateMemberRoleMutation.mutateAsync({
          role: values.role,
          memberId: selectedStaff.memberId,
          organizationId: activeClinicQuery.data?.id ?? null
        });
      }
      closeDialog();
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  const handleRemove = async () => {
    if (!selectedStaff) return;

    try {
      await removeClinicMemberMutation.mutateAsync({
        memberIdOrEmail: selectedStaff.email,
        organizationId: activeClinicQuery.data?.id ?? null
      });
    } catch (error) {
      handleFormApiError(error, form);
    }
  };

  const handleAddAsDentist = async () => {
    if (!selectedStaff) return;

    try {
      await promoteMemberMutation.mutateAsync({
        memberId: selectedStaff.memberId
      });
    } catch (error) {
      handleFormApiError(error, form);
    }
  };

  const _toggleDentist = useCallback(() => {
    if (isDentist) {
      setPendingDentistRemoval((prev) => !prev);
    } else {
      handleAddAsDentist();
    }
  }, [isDentist, handleAddAsDentist]);

  const handleRemoveFromDentists = async () => {
    if (!selectedStaff || !dentistId) return;

    try {
      await deleteDentistMutation.mutateAsync(dentistId);

      const values = form.getValues();
      if (values.role !== selectedStaff.currentRole) {
        await updateMemberRoleMutation.mutateAsync({
          role: values.role,
          memberId: selectedStaff.memberId,
          organizationId: activeClinicQuery.data?.id ?? null
        });
      }
      closeDialog();
    } catch (error) {
      handleFormApiError(error, form);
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
    selectedStaff?.userId === memberRoleQuery.data?.userId;

  return {
    isOpen,
    canUpdateRoles,
    openDialog,
    closeDialog,
    form,
    onSubmit,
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
