import type { TFunction } from 'i18next';
import z from 'zod';

import { STAFF_ROLES, type StaffRole } from './edit-staff-dialog';

export const INVITABLE_STAFF_ROLES: StaffRole[] = [
  'admin',
  'dentist',
  'receptionist'
];

const INVITATION_CODE_REGEX = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/i;

export function isValidEmail(value: string): boolean {
  return z.string().email().safeParse(value).success;
}

export function isValidInvitationCode(value: string): boolean {
  return INVITATION_CODE_REGEX.test(value);
}

export function createInviteMemberFormSchema(t: TFunction) {
  return z.object({
    emailOrCode: z
      .string({
        message: t('staff.inviteMemberDialog.validation.emailOrCodeRequired')
      })
      .min(1, {
        message: t('staff.inviteMemberDialog.validation.emailOrCodeRequired')
      })
      .max(255, { message: t('staff.inviteMemberDialog.validation.emailMax') })
      .refine(
        (val) => isValidEmail(val) || isValidInvitationCode(val),
        { message: t('staff.inviteMemberDialog.validation.emailOrCodeInvalid') }
      ),
    role: z.enum(STAFF_ROLES, {
      message: t('staff.inviteMemberDialog.validation.roleRequired')
    })
  });
}

export type InviteMemberDialogFormSchema = z.infer<
  ReturnType<typeof createInviteMemberFormSchema>
>;
