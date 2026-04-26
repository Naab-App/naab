import { useCallback, useRef, useState } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { handleConvexError } from '@/lib/errors';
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
  const currentUser = authHooks.useGetCurrentUser().data;
  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const membershipContextQuery = staffHooks.useGetStaffContext({
    enabled: !!activeClinic?.id
  });
  const membershipContext = membershipContextQuery.data;
  const currentUserRole = membershipContext?.role ?? null;
  const currentUserId = currentUser?._id;
  const removeMember = staffHooks.useRemoveStaffMember();
  const cancelInvite = staffHooks.useCancelStaffInvite();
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

    void (async () => {
      try {
        if (selectedStaff.status === 'pending') {
          await cancelInvite.mutateAsync(selectedStaff.memberId);
        } else {
          await removeMember.mutateAsync(selectedStaff.memberId);
        }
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
