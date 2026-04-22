import { useCallback, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { useMutation, useQuery } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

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
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const currentUser = useQuery(
    convexApi.users.getCurrentUser,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const membershipContext = useQuery(
    convexApi.clinicMembers.getContext,
    convexAuthedQuerySkip || !activeClinic?.id
      ? 'skip'
      : { clinicId: activeClinic.id }
  );
  const currentUserRole = membershipContext?.role ?? null;
  const currentUserId = currentUser?._id;
  const removeMember = useMutation(convexApi.clinicMembers.remove);
  const cancelInvite = useMutation(convexApi.clinicMembers.cancelInvite);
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
      !activeClinic?.id
    ) {
      return;
    }
    deleteInFlightRef.current = true;
    setIsOpen(false);
    if (selectedStaff.status === 'pending') {
      void (async () => {
        try {
          await cancelInvite({
            clinicId: activeClinic.id,
            memberId: selectedStaff.memberId
          });
          toast.success(t('staff.editStaffDialog.removeSuccess'));
        } catch (error) {
          handleConvexError(error);
        } finally {
          deleteInFlightRef.current = false;
        }
      })();

      return;
    }

    void (async () => {
      try {
        await removeMember({
          clinicId: activeClinic.id,
          memberId: selectedStaff.memberId
        });
        toast.success(t('staff.editStaffDialog.removeSuccess'));
      } catch (error) {
        handleConvexError(error);
      } finally {
        deleteInFlightRef.current = false;
      }
    })();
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
