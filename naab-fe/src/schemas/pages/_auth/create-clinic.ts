import {
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH
} from '@naab/shared/validation';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createClinicFormSchema(t: TFunction) {
  return z.object({
    clinicName: z
      .string()
      .trim()
      .min(DISPLAY_NAME_MIN_LENGTH, {
        message: t('createClinic.validation.clinicNameMin')
      })
      .max(DISPLAY_NAME_MAX_LENGTH, {
        message: t('createClinic.validation.clinicNameMax')
      })
  });
}

export type CreateClinicFormSchema = z.infer<
  ReturnType<typeof createClinicFormSchema>
>;
