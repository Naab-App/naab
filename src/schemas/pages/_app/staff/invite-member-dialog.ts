import type { TFunction } from 'i18next';
import z from 'zod';

import { STAFF_ROLES, type StaffRole } from './edit-staff-dialog';

export const INVITABLE_STAFF_ROLES: StaffRole[] = [
  'admin',
  'dentist',
  'receptionist'
];

export function createInviteMemberFormSchema(t: TFunction) {
  return z.object({
    email: z
      .string({
        message: t('staff.inviteMemberDialog.validation.emailRequired')
      })
      .min(1, {
        message: t('staff.inviteMemberDialog.validation.emailRequired')
      })
      .email({ message: t('staff.inviteMemberDialog.validation.emailInvalid') })
      .max(255, { message: t('staff.inviteMemberDialog.validation.emailMax') }),
    role: z.enum(STAFF_ROLES, {
      message: t('staff.inviteMemberDialog.validation.roleRequired')
    })
  });
}

export type InviteMemberDialogFormSchema = z.infer<
  ReturnType<typeof createInviteMemberFormSchema>
>;
