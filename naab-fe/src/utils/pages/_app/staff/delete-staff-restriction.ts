import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';

export interface DeleteStaffRestrictionInput {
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
