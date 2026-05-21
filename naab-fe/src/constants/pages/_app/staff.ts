export const STAFF_ROLES = [
  'owner',
  'admin',
  'dentist',
  'receptionist',
  'member'
] as const;
export const EDITABLE_STAFF_ROLES = [
  'admin',
  'dentist',
  'receptionist'
] as const;
export const INVITABLE_STAFF_ROLES = EDITABLE_STAFF_ROLES;
export type {
  StaffRole,
  InvitableStaffRole
} from '@/@types/pages/constants/_app/staff';
