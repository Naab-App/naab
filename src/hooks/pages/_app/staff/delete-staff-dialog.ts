import { useState } from 'react';

import { clinics } from '@/api/clinics';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseDeleteStaffDialogHook = ReturnType<typeof useDeleteStaffDialog>;

export interface DeleteStaffData {
  memberId: string;
  odataUserId: string;
  name: string;
  email: string;
  role: StaffRole;
}

export function useDeleteStaffDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<DeleteStaffData | null>(
    null
  );
  const memberRoleQuery = clinics.useGetActiveClinicMemberRole();
  const activeClinicQuery = clinics.useGetActiveClinic();
  const { hasPermission, role: currentUserRole } = usePermissions();
  const currentUserId = memberRoleQuery.data?.userId;
  const canManageStaff = hasPermission(PERMISSIONS.ROLES_DELETE);
  const deleteStaffMemberMutation = clinics.useDeleteStaffMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeSuccess'));
      closeDialog(true);
    }
  });
  const openDialog = (staff: DeleteStaffData) => {
    if (!canManageStaff) {
      toast.error(t('staff.deleteStaffDialog.adminOrOwnerOnly'));
      return;
    }
    if (staff.role === 'owner') {
      toast.error(t('staff.editStaffDialog.cannotEditOwnerRole'));
      return;
    }
    if (staff.odataUserId === currentUserId) {
      return;
    }
    if (currentUserRole === 'admin' && staff.role === 'admin') {
      return;
    }
    setSelectedStaff(staff);
    setIsOpen(true);
  };
  const closeDialog = (force = false) => {
    if (!force && deleteStaffMemberMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setTimeout(() => {
      setSelectedStaff(null);
    }, 300);
  };
  const confirmDelete = async () => {
    if (!selectedStaff || !activeClinicQuery.data?.id) {
      return;
    }
    try {
      await deleteStaffMemberMutation.mutateAsync({
        organizationId: activeClinicQuery.data.id,
        memberId: selectedStaff.memberId
      });
    } catch (error) {
      handleApiError(error);
    }
  };
  const canDeleteStaff = (staff: DeleteStaffData) => {
    if (!canManageStaff) return false;
    if (staff.role === 'owner') return false;
    if (staff.odataUserId === currentUserId) return false;
    if (currentUserRole === 'admin' && staff.role === 'admin') return false;
    return true;
  };
  return {
    isOpen,
    selectedStaff,
    isDeleting: deleteStaffMemberMutation.isPending,
    canManageStaff,
    currentUserId,
    openDialog,
    closeDialog,
    confirmDelete,
    canDeleteStaff
  };
}
