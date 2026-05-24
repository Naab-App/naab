import { normalizeEmailAddress } from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createInviteMemberFormSchema(t: TFunction, userEmail?: string) {
  const selfEmail = userEmail ? normalizeEmailAddress(userEmail) : undefined;

  return z.object({
    email: z
      .string({
        message: t('staff.inviteMemberDialog.validation.emailRequired')
      })
      .trim()
      .min(1, {
        message: t('staff.inviteMemberDialog.validation.emailRequired')
      })
      .max(255, { message: t('staff.inviteMemberDialog.validation.emailMax') })
      .email({ message: t('staff.inviteMemberDialog.validation.emailInvalid') })
      .refine(
        (email) =>
          !selfEmail || normalizeEmailAddress(email) !== selfEmail,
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
