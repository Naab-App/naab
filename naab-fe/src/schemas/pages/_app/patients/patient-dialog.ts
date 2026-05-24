import { normalizePhoneForSubmission, validatePhone } from '@naab/shared/phone';
import { createPhoneSchema } from '@/schemas/common/phone';
import type { TFunction } from 'i18next';
import z from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_AGE_YEARS = 150;

function isValidIsoBirthDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date > today) return false;

  const minDate = new Date(today);
  minDate.setFullYear(minDate.getFullYear() - MAX_AGE_YEARS);

  return date >= minDate;
}

function buildPatientPhoneSchema(
  invalidMessage: string,
  originalPhone: string
) {
  if (originalPhone === '') {
    return createPhoneSchema({ invalidMessage });
  }

  return z
    .string()
    .optional()
    .refine(
      (value) => {
        const normalized = value?.trim() ?? '';
        if (normalized === '' || normalized === originalPhone) return true;

        return validatePhone(normalized).valid;
      },
      { message: invalidMessage }
    )
    .transform((value) => normalizePhoneForSubmission(value));
}

export function createPatientFormSchema(
  t: TFunction,
  options?: { originalPhone?: string | null }
) {
  const originalPhone = options?.originalPhone?.trim() ?? '';
  const phoneInvalidMessage = t(
    'patients.patientDialog.validation.phoneInvalid'
  );

  return z.object({
    name: z
      .string()
      .trim()
      .min(1, {
        message: t('patients.patientDialog.validation.nameRequired')
      })
      .min(3, { message: t('patients.patientDialog.validation.nameMin') })
      .max(100, { message: t('patients.patientDialog.validation.nameMax') }),
    phone: buildPatientPhoneSchema(phoneInvalidMessage, originalPhone),
    gender: z.enum(['male', 'female']).nullish(),
    dateOfBirth: z
      .string()
      .nullable()
      .refine((value) => value === null || isValidIsoBirthDate(value), {
        message: t('patients.patientDialog.validation.dateOfBirthInvalid')
      })
  });
}

export type PatientFormSchema = z.infer<
  ReturnType<typeof createPatientFormSchema>
>;
