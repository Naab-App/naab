import type { TFunction } from 'i18next';
import z from 'zod';

import { validatePhone } from '@/schemas/common/phone';

interface CreatePatientFormSchemaOptions {
  allowUnchangedLegacyPhone?: boolean;
  originalPhone?: string | null;
}

const normalizePhone = (value: string | null | undefined) => value?.trim() ?? '';

export function createPatientFormSchema(
  t: TFunction,
  options?: CreatePatientFormSchemaOptions
) {
  const allowUnchangedLegacyPhone = options?.allowUnchangedLegacyPhone ?? false;
  const originalPhone = normalizePhone(options?.originalPhone);

  return z.object({
    name: z
      .string({
        message: t('patients.patientDialog.validation.nameRequired')
      })
      .min(1, {
        message: t('patients.patientDialog.validation.nameRequired')
      })
      .min(3, { message: t('patients.patientDialog.validation.nameMin') })
      .max(100, { message: t('patients.patientDialog.validation.nameMax') }),
    phone: z.string().optional().refine(
      (value) => {
        const normalizedValue = normalizePhone(value);
        if (normalizedValue === '') {
          return true;
        }
        if (validatePhone(normalizedValue).valid) {
          return true;
        }
        if (allowUnchangedLegacyPhone && normalizedValue === originalPhone) {
          return true;
        }
        return false;
      },
      {
        message: t('patients.patientDialog.validation.phoneInvalid')
      }
    ),
    gender: z.enum(['male', 'female']).nullable().optional(),
    age: z
      .number({
        message: t('patients.patientDialog.validation.ageInvalid')
      })
      .int({ message: t('patients.patientDialog.validation.ageInvalid') })
      .min(0, { message: t('patients.patientDialog.validation.ageMin') })
      .max(150, { message: t('patients.patientDialog.validation.ageMax') })
      .nullable()
      .optional()
  });
}

export type PatientFormSchema = z.infer<
  ReturnType<typeof createPatientFormSchema>
>;
