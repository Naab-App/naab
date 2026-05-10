import type { TFunction } from 'i18next';
import z from 'zod';

export function createAllergyFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, {
        message: t('allergies.addAllergyDialog.validation.nameRequired')
      })
      .max(100, {
        message: t('allergies.addAllergyDialog.validation.nameMax')
      }),
    dangerLevel: z.enum(['danger', 'normal']),
    description: z
      .string()
      .trim()
      .max(500, {
        message: t('allergies.addAllergyDialog.validation.descriptionMax')
      })
      .optional()
      .nullable()
  });
}

export type AllergyFormSchema = z.infer<
  ReturnType<typeof createAllergyFormSchema>
>;
