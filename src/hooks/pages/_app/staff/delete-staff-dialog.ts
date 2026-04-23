import { useCallback, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { handleConvexError } from '@/lib/convex/errors';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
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

type DeleteStaffRestriction = 'owner' | 'self' | 'admin';

function getDeleteStaffRestriction(
  staff: DeleteStaffData,
  currentUserId: string | undefined,
  currentUserRole: string | null
): DeleteStaffRestriction | null {
  if (staff.role === 'owner') return 'owner';
  if (staff.odataUserId === currentUserId) return 'self';
  if (currentUserRole === 'admin' && staff.role === 'admin') return 'admin';

  return null;
}

export function useDeleteStaffDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<DeleteStaffData | null>(
    null
  );
  const deleteInFlightRef = useRef(false);
  const currentUser = useQuery(convexApi.users.getCurrentUser, {});
  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const membershipContext = useQuery(
    convexApi.clinicMembers.getContext,
    !activeClinic?.id ? 'skip' : {}
  );
  const currentUserRole = membershipContext?.role ?? null;
  const currentUserId = currentUser?._id;
  const removeMember = useMutation(convexApi.clinicMembers.remove);
  const cancelInvite = useMutation(convexApi.clinicMembers.cancelInvite);
  const canDeleteStaff = useCallback(
    (staff: DeleteStaffData) =>
      getDeleteStaffRestriction(staff, currentUserId, currentUserRole) === null,
    [currentUserId, currentUserRole]
  );
  const openDialog = useCallback(
    (staff: DeleteStaffData) => {
      const restriction = getDeleteStaffRestriction(
        staff,
        currentUserId,
        currentUserRole
      );
      if (restriction === 'owner') {
        toast.error(t('staff.editStaffDialog.cannotEditOwnerRole'));

        return;
      }
      if (restriction !== null) {
        return;
      }
      setSelectedStaff(staff);
      setIsOpen(true);
    },
    [currentUserId, currentUserRole, t]
  );
  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);
  const confirmDelete = useCallback(() => {
    if (deleteInFlightRef.current || !selectedStaff || !activeClinic?.id) {
      return;
    }

    deleteInFlightRef.current = true;
    setIsOpen(false);

    const deleteStaffAction =
      selectedStaff.status === 'pending' ? cancelInvite : removeMember;

    void (async () => {
      try {
        await deleteStaffAction({
          memberId: selectedStaff.memberId
        });
        toast.success(t('staff.editStaffDialog.removeSuccess'));
      } catch (error) {
        handleConvexError(error);
      } finally {
        deleteInFlightRef.current = false;
      }
    })();
  }, [activeClinic?.id, cancelInvite, removeMember, selectedStaff, t]);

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
