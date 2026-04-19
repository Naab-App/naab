import type { TFunction } from 'i18next';
import z from 'zod';

/**
 * System roles (other than `owner`/`patient`) that should appear as
 * invitation targets in the UI. The actual set of selectable roles at
 * runtime is filtered against the clinic's real role list returned from
 * Convex (so custom roles + admin overrides still work), but this ordering
 * drives how the default system roles are displayed.
 */
export const INVITABLE_STAFF_ROLES = [
  'admin',
  'dentist',
  'receptionist'
] as const;
export type InvitableStaffRole = (typeof INVITABLE_STAFF_ROLES)[number];

export function isValidEmail(value: string): boolean {
  return z.string().email().safeParse(value).success;
}

export function createInviteMemberFormSchema(t: TFunction, userEmail?: string) {
  return z.object({
    email: z
      .string({
        message: t('staff.inviteMemberDialog.validation.emailRequired')
      })
      .min(1, {
        message: t('staff.inviteMemberDialog.validation.emailRequired')
      })
      .max(255, { message: t('staff.inviteMemberDialog.validation.emailMax') })
      .refine((val) => isValidEmail(val), {
        message: t('staff.inviteMemberDialog.validation.emailInvalid')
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
    roleId: z
      .string({
        message: t('staff.inviteMemberDialog.validation.roleRequired')
      })
      .min(1, {
        message: t('staff.inviteMemberDialog.validation.roleRequired')
      })
  });
}

export type InviteMemberDialogFormSchema = z.infer<
  ReturnType<typeof createInviteMemberFormSchema>
>;
