import type { TFunction } from 'i18next';
import z from 'zod';

export const STAFF_ROLES = [
  'owner',
  'admin',
  'dentist',
  'receptionist',
  'member'
] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export const EDITABLE_STAFF_ROLES = [
  'admin',
  'dentist',
  'receptionist'
] as const;

export function createEditStaffFormSchema(t: TFunction) {
  return z.object({
    role: z.enum(STAFF_ROLES, {
      message: t('staff.editStaffDialog.validation.roleRequired')
    })
  });
}

export type EditStaffDialogFormSchema = z.infer<
  ReturnType<typeof createEditStaffFormSchema>
>;
