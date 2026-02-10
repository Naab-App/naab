import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditDentistFormSchema(t: TFunction) {
  return z.object({
    commissionRate: z
      .number()
      .int({
        message: t(
          'dentists.editDentistDialog.validation.commissionRateInteger'
        )
      })
      .min(0, {
        message: t('dentists.editDentistDialog.validation.commissionRateMin')
      })
      .max(100, {
        message: t('dentists.editDentistDialog.validation.commissionRateMax')
      })
      .nullish(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/)
  });
}

export type EditDentistDialogFormSchema = z.infer<
  ReturnType<typeof createEditDentistFormSchema>
>;
