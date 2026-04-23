import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditClinicNameSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, {
        message: t('settings.clinic.editNameDialog.validation.minLength')
      })
      .max(100, {
        message: t('settings.clinic.editNameDialog.validation.maxLength')
      })
  });
}

export type EditClinicNameFormSchema = z.infer<
  ReturnType<typeof createEditClinicNameSchema>
>;
