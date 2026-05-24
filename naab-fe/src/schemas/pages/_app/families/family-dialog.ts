import type { TFunction } from 'i18next';
import z from 'zod';

export interface FamilyFormSchema {
  name: string;
}

export function createFamilyFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { message: t('families.dialog.validation.nameRequired') })
      .max(100, { message: t('families.dialog.validation.nameMax') })
  });
}
