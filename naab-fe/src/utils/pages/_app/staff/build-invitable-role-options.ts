import { type ConvexClinicRole } from '@/lib/convex/api';
import {
  INVITABLE_STAFF_ROLES,
  type InvitableStaffRole
} from '@/schemas/pages/_app/staff/invite-member-dialog';

export interface InvitableRoleOption {
  id: string;
  name: string;
  isSystem: boolean;
}

const INVITABLE_ROLE_ORDER = new Map<string, number>(
  INVITABLE_STAFF_ROLES.map((role, index) => [role, index])
);

export function buildInvitableRoleOptions(
  roles: ConvexClinicRole[] | undefined
): InvitableRoleOption[] {
  if (!roles) {
    return [];
  }

  const filtered = roles.filter(
    (role) => role.name !== 'owner' && role.name !== 'patient'
  );

  return filtered
    .map((role) => ({
      id: role._id,
      name: role.name,
      isSystem: INVITABLE_ROLE_ORDER.has(role.name as InvitableStaffRole)
    }))
    .sort((a, b) => {
      const aIndex =
        INVITABLE_ROLE_ORDER.get(a.name) ?? Number.MAX_SAFE_INTEGER;
      const bIndex =
        INVITABLE_ROLE_ORDER.get(b.name) ?? Number.MAX_SAFE_INTEGER;
      if (aIndex !== bIndex) {
        return aIndex - bIndex;
      }

      return a.name.localeCompare(b.name);
    });
}
