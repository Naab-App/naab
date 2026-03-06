import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditDentistFormSchema(t: TFunction) {
  return z.object({
    commissionRate: z
      .number()
      .int({
        message: t('common.validation.numberExceededMax')
      })
      .min(0, {
        message: t('dentists.editDentistDialog.validation.commissionRateMin')
      })
      .max(100, {
        message: t('common.validation.numberExceededMax')
      })
      .max(99999, {
        message: t('common.validation.numberExceededMax')
      })
      .nullish(),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/, {
      message: t('dentists.editDentistDialog.validation.colorInvalid')
    })
  });
}

export type EditDentistDialogFormSchema = z.infer<
  ReturnType<typeof createEditDentistFormSchema>
>;
