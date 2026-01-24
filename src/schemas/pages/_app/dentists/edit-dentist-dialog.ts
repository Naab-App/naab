import z from 'zod';

import type { TFunction } from 'i18next';

export function createEditDentistFormSchema(t: TFunction) {
  return z.object({
    specialization: z
      .string()
      .max(255, {
        message: t('dentists.editDentistDialog.validation.specializationMax')
      })
      .optional(),
    commissionRate: z
      .number()
      .int()
      .min(0, {
        message: t('dentists.editDentistDialog.validation.commissionRateMin')
      })
      .max(100, {
        message: t('dentists.editDentistDialog.validation.commissionRateMax')
      })
  });
}

export type EditDentistDialogFormSchema = z.infer<
  ReturnType<typeof createEditDentistFormSchema>
>;
