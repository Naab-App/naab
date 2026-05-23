import { auth as authHooks } from '@/lib/convex/data/auth';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as staffHooks } from '@/lib/convex/data/staff';

export function useStaffMembershipContext() {
  const currentUser = authHooks.useGetCurrentUser().data;
  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicId = activeClinic?.id ?? null;
  const membershipContextQuery = staffHooks.useGetStaffContext({
    enabled: !!activeClinicId
  });

  return {
    activeClinicId,
    currentUserId: currentUser?._id,
    currentUserRole: membershipContextQuery.data?.role ?? null
  };
}
