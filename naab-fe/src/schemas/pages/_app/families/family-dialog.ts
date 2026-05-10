import type { TFunction } from 'i18next';
import z from 'zod';

export function createFamilyFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, {
        message: t('families.dialog.validation.nameRequired')
      })
      .max(100, {
        message: t('families.dialog.validation.nameMax')
      })
  });
}

export type FamilyFormSchema = z.infer<
  ReturnType<typeof createFamilyFormSchema>
>;
