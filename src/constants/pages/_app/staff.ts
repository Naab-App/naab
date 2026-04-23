export const STAFF_ROLES = [
  'owner',
  'admin',
  'dentist',
  'receptionist',
  'member'
] as const;
export type { StaffRole } from '@/@types/pages/constants/_app/staff';

export const EDITABLE_STAFF_ROLES = [
  'admin',
  'dentist',
  'receptionist'
] as const;

export const INVITABLE_STAFF_ROLES = [
  'admin',
  'dentist',
  'receptionist'
] as const;
export type { InvitableStaffRole } from '@/@types/pages/constants/_app/staff';
