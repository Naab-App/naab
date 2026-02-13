import type { TFunction } from 'i18next';
import z from 'zod';

import { createPhoneSchema, validatePhone } from '@/schemas/common/phone';

interface CreatePatientFormSchemaOptions {
  allowUnchangedLegacyPhone?: boolean;
  originalPhone?: string | null;
}

const normalizePhone = (value: string | null | undefined) =>
  value?.trim() ?? '';

function buildPatientPhoneSchema(
  invalidMessage: string,
  allowUnchangedLegacyPhone: boolean,
  originalPhone: string
) {
  if (!allowUnchangedLegacyPhone || originalPhone === '') {
    return createPhoneSchema({ invalidMessage });
  }

  return z
    .string()
    .optional()
    .refine(
      (value) => {
        const normalized = normalizePhone(value);
        if (normalized === '') return true;
        if (normalized === originalPhone) return true;
        return validatePhone(normalized).valid;
      },
      { message: invalidMessage }
    );
}

export function createPatientFormSchema(
  t: TFunction,
  options?: CreatePatientFormSchemaOptions
) {
  const allowUnchangedLegacyPhone = options?.allowUnchangedLegacyPhone ?? false;
  const originalPhone = normalizePhone(options?.originalPhone);
  const phoneInvalidMessage = t(
    'patients.patientDialog.validation.phoneInvalid'
  );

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
    phone: buildPatientPhoneSchema(
      phoneInvalidMessage,
      allowUnchangedLegacyPhone,
      originalPhone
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
