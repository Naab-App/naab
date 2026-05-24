import { HEX_COLOR_REGEX } from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditDentistFormSchema(t: TFunction) {
  const numberError = t('common.validation.numberExceededMax');

  return z.object({
    commissionRate: z
      .number({ message: numberError })
      .int({ message: numberError })
      .min(0, {
        message: t('dentists.editDentistDialog.validation.commissionRateMin')
      })
      .max(100, { message: numberError })
      .nullable(),
    color: z.string().regex(HEX_COLOR_REGEX, {
      message: t('dentists.editDentistDialog.validation.colorInvalid')
    })
  });
}

export type EditDentistDialogFormSchema = z.infer<
  ReturnType<typeof createEditDentistFormSchema>
>;
