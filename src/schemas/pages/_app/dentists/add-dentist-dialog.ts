import z from 'zod';

import type { TFunction } from 'i18next';

export function createInviteDentistFormSchema(t: TFunction) {
  return z.object({
    email: z
      .string({ message: t('dentists.addDentistDialog.validation.emailRequired') })
      .min(1, {
        message: t('dentists.addDentistDialog.validation.emailRequired')
      })
      .email({ message: t('dentists.addDentistDialog.validation.emailInvalid') })
      .max(255, { message: t('dentists.addDentistDialog.validation.emailMax') })
  });
}

export type InviteDentistDialogFormSchema = z.infer<ReturnType<typeof createInviteDentistFormSchema>>;

// Keep old exports for backwards compatibility during migration
export const createAddDentistFormSchema = createInviteDentistFormSchema;
export type AddDentistDialogFormSchema = InviteDentistDialogFormSchema;
