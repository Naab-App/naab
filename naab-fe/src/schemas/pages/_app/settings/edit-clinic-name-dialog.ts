import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditClinicNameSchema(t: TFunction) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(DISPLAY_NAME_MIN_LENGTH, {
        message: t('settings.clinic.editNameDialog.validation.minLength')
      })
      .max(DISPLAY_NAME_MAX_LENGTH, {
        message: t('settings.clinic.editNameDialog.validation.maxLength')
      })
  });
}

export type EditClinicNameFormSchema = z.infer<
  ReturnType<typeof createEditClinicNameSchema>
>;
