import type { TFunction } from 'i18next';
import z from 'zod';

export function createAddDentistFormSchema(t: TFunction) {
  return z.object({
    memberId: z
      .string({
        message: t('dentists.addDentistDialog.validation.memberRequired')
      })
      .min(1, {
        message: t('dentists.addDentistDialog.validation.memberRequired')
      })
  });
}

export type AddDentistDialogFormSchema = z.infer<
  ReturnType<typeof createAddDentistFormSchema>
>;
