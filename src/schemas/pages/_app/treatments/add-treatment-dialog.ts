import type { TFunction } from 'i18next';
import z from 'zod';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function createAddTreatmentFormSchema(t: TFunction) {
  const priceRequiredMessage = t(
    'treatments.addTreatmentDialog.validation.priceRequired'
  );

  return z.object({
    name: z
      .string({
        message: t('treatments.addTreatmentDialog.validation.nameRequired')
      })
      .trim()
      .min(1, {
        message: t('treatments.addTreatmentDialog.validation.nameRequired')
      })
      .min(2, {
        message: t('treatments.addTreatmentDialog.validation.nameMin')
      })
      .max(120, {
        message: t('treatments.addTreatmentDialog.validation.nameMax')
      }),
    price: z
      .union([
        z.literal(''),
        z.undefined(),
        z
          .number({
            message: priceRequiredMessage
          })
          .int({
            message: t('common.validation.numberExceededMax')
          })
          .min(0, {
            message: t('treatments.addTreatmentDialog.validation.priceMin')
          })
          .max(99999, {
            message: t('common.validation.numberExceededMax')
          })
      ])
      .refine((v) => v !== '' && v !== undefined, {
        message: priceRequiredMessage
      })
      .transform((v) => (typeof v === 'number' ? v : 0)),
    color: z
      .string({
        message: t('treatments.addTreatmentDialog.validation.colorRequired')
      })
      .trim()
      .regex(HEX_COLOR_REGEX, {
        message: t('treatments.addTreatmentDialog.validation.colorInvalid')
      }),
    isActive: z.boolean(),
    sortOrder: z
      .number()
      .int({
        message: t('treatments.addTreatmentDialog.validation.sortOrderInteger')
      })
      .min(0, {
        message: t('treatments.addTreatmentDialog.validation.sortOrderMin')
      })
      .max(99999, { message: t('common.validation.numberExceededMax') })
  });
}

export type AddTreatmentDialogFormSchema = z.infer<
  ReturnType<typeof createAddTreatmentFormSchema>
>;

export type AddTreatmentDialogFormInputSchema = z.input<
  ReturnType<typeof createAddTreatmentFormSchema>
>;
