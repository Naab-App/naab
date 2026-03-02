import {
  STAFF_ROLES,
  type StaffRole
} from '@/schemas/pages/_app/staff/edit-staff-dialog';
import type { TFunction } from 'i18next';
import z from 'zod';

export const INVITABLE_STAFF_ROLES: StaffRole[] = [
  'admin',
  'dentist',
  'receptionist'
];

/**
 * Maps our staff roles to better-auth's accepted roles for invite-member API.
 * better-auth organization plugin only accepts: admin, member, owner.
 * Naab RBAC has no "member" role, so we use "admin" for dentist/receptionist
 * as a workaround until the backend adds custom roles to better-auth.
 * See: https://www.better-auth.com/docs/plugins/organization
 */
export const STAFF_ROLE_TO_AUTH_ROLE: Record<
  (typeof INVITABLE_STAFF_ROLES)[number],
  'admin' | 'member' | 'owner'
> = {
  admin: 'admin',
  dentist: 'admin',
  receptionist: 'admin'
};

const INVITATION_CODE_REGEX = /^[A-Z0-9]{6}$/i;

export function isValidEmail(value: string): boolean {
  return z.string().email().safeParse(value).success;
}

export function isValidInvitationCode(value: string): boolean {
  return INVITATION_CODE_REGEX.test(value);
}

export function createInviteMemberFormSchema(t: TFunction, userEmail?: string) {
  return z.object({
    emailOrCode: z
      .string({
        message: t('staff.inviteMemberDialog.validation.emailOrCodeRequired')
      })
      .min(1, {
        message: t('staff.inviteMemberDialog.validation.emailOrCodeRequired')
      })
      .max(255, { message: t('staff.inviteMemberDialog.validation.emailMax') })
      .refine((val) => isValidEmail(val) || isValidInvitationCode(val), {
        message: t('staff.inviteMemberDialog.validation.emailOrCodeInvalid')
      })
      .refine(
        (val) => {
          if (!userEmail || !isValidEmail(val)) return true;

          return val.trim().toLowerCase() !== userEmail.toLowerCase();
        },
        {
          message: t('staff.inviteMemberDialog.validation.cannotInviteSelf')
        }
      ),
    role: z.enum(STAFF_ROLES, {
      message: t('staff.inviteMemberDialog.validation.roleRequired')
    })
  });
}

export type InviteMemberDialogFormSchema = z.infer<
  ReturnType<typeof createInviteMemberFormSchema>
>;
