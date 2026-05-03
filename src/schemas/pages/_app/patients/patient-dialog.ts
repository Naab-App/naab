import {
  createPhoneSchema,
  normalizePhoneForSubmission,
  validatePhone
} from '@/schemas/common/phone';
import type { TFunction } from 'i18next';
import z from 'zod';

interface CreatePatientFormSchemaOptions {
  allowUnchangedLegacyPhone?: boolean;
  originalPhone?: string | null;
}

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_AGE_YEARS = 150;

const normalizePhone = (value: string | null | undefined) =>
  value?.trim() ?? '';

function isValidIsoBirthDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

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
  if (date < minDate) return false;

  return true;
}

function buildPatientDateOfBirthSchema(invalidMessage: string) {
  return z
    .string()
    .nullable()
    .refine(
      (value) => {
        if (value === null) return true;

        return isValidIsoBirthDate(value);
      },
      { message: invalidMessage }
    );
}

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
    )
    .transform((value) => normalizePhoneForSubmission(value));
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
      .trim()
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
    dateOfBirth: buildPatientDateOfBirthSchema(
      t('patients.patientDialog.validation.dateOfBirthInvalid')
    )
  });
}

export type PatientFormSchema = z.infer<
  ReturnType<typeof createPatientFormSchema>
>;
