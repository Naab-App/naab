import { useCallback, useRef } from 'react';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { handleError } from '@/lib/errors';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useEntityDialogState } from '@/hooks/common/entity-dialog-state';

export type UseDeleteStaffDialogHook = ReturnType<typeof useDeleteStaffDialog>;

export interface DeleteStaffData {
  memberId: string;
  odataUserId: string;
  name: string;
  email: string;
  role: StaffRole;
  status: 'active' | 'pending';
}

interface DeleteStaffRestrictionInput {
  odataUserId: string;
  role: StaffRole;
}

export type DeleteStaffRestriction = 'owner' | 'self' | 'admin';

export function getDeleteStaffRestriction(
  staff: DeleteStaffRestrictionInput,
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
  const entityDialogState = useEntityDialogState<DeleteStaffData>();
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
      entityDialogState.open(staff);
    },
    [currentUserId, currentUserRole, entityDialogState.open, t]
  );
  const confirmDelete = useCallback(() => {
    const selectedStaff = entityDialogState.item;
    if (deleteInFlightRef.current || !selectedStaff || !activeClinic?.id) {
      return;
    }

    deleteInFlightRef.current = true;
    entityDialogState.close();

    void (async () => {
      try {
        if (selectedStaff.status === 'pending') {
          await cancelInvite.mutateAsync(selectedStaff.memberId);
        } else {
          await removeMember.mutateAsync(selectedStaff.memberId);
        }
        toast.success(t('staff.editStaffDialog.removeSuccess'));
      } catch (error) {
        handleError(error);
      } finally {
        deleteInFlightRef.current = false;
      }
    })();
  }, [
    activeClinic?.id,
    cancelInvite,
    entityDialogState.close,
    entityDialogState.item,
    removeMember,
    t
  ]);

  return {
    isOpen: entityDialogState.isOpen,
    selectedStaff: entityDialogState.item,
    currentUserId,
    openDialog,
    closeDialog: entityDialogState.close,
    confirmDelete,
    canDeleteStaff
  };
}
