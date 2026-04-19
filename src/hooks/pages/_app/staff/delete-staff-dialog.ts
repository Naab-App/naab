import { useCallback, useRef, useState } from 'react';
import { api } from '@/api';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSession } from '@/hooks/common/use-session';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseDeleteStaffDialogHook = ReturnType<typeof useDeleteStaffDialog>;

export interface DeleteStaffData {
  memberId: string;
  odataUserId: string;
  name: string;
  email: string;
  role: StaffRole;
  status: 'active' | 'pending';
}

export function useDeleteStaffDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<DeleteStaffData | null>(
    null
  );
  const deleteInFlightRef = useRef(false);
  const session = useSession();
  const activeClinicQuery = api.clinics.hooks.useGetActiveClinic();
  const { role: currentUserRole } = usePermissions();
  const currentUserId = session.data?.user?.id;
  const deleteStaffMemberMutation = api.clinics.hooks.useDeleteStaffMember({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeSuccess'));
    }
  });
  const cancelInvitationMutation = api.clinics.hooks.useCancelClinicInvitation({
    onSuccess: () => {
      toast.success(t('staff.editStaffDialog.removeSuccess'));
    }
  });
  const openDialog = useCallback(
    (staff: DeleteStaffData) => {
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
    },
    [currentUserId, currentUserRole, t]
  );
  const closeDialog = () => {
    setIsOpen(false);
  };
  const confirmDelete = () => {
    if (
      deleteInFlightRef.current ||
      !selectedStaff ||
      !activeClinicQuery.data?.id
    ) {
      return;
    }
    deleteInFlightRef.current = true;
    setIsOpen(false);
    if (selectedStaff.status === 'pending') {
      cancelInvitationMutation.mutate(
        { invitationId: selectedStaff.memberId },
        {
          onError: (error: unknown) => handleApiError(error),
          onSettled: () => {
            deleteInFlightRef.current = false;
          }
        }
      );

      return;
    }

    deleteStaffMemberMutation.mutate(
      {
        organizationId: activeClinicQuery.data.id,
        memberId: selectedStaff.memberId
      },
      {
        onError: (error: unknown) => handleApiError(error),
        onSettled: () => {
          deleteInFlightRef.current = false;
        }
      }
    );
  };
  const canDeleteStaff = useCallback(
    (staff: DeleteStaffData) => {
      if (staff.role === 'owner') return false;
      if (staff.odataUserId === currentUserId) return false;
      if (currentUserRole === 'admin' && staff.role === 'admin') return false;

      return true;
    },
    [currentUserId, currentUserRole]
  );

  return {
    isOpen,
    selectedStaff,
    currentUserId,
    openDialog,
    closeDialog,
    confirmDelete,
    canDeleteStaff
  };
}
