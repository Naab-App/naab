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

  return z
    .object({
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
      dentitionType: z.enum(['adult', 'child']).optional(),
      dateOfBirth: z.date().nullable().optional()
    })
    .superRefine((data, ctx) => {
      const dob = data.dateOfBirth;
      if (!dob) return;

      const calendar = (d: Date) =>
        new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dobDay = calendar(dob);
      const today = calendar(new Date());
      if (dobDay > today) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t('patients.patientDialog.validation.dateOfBirthFuture'),
          path: ['dateOfBirth']
        });

        return;
      }

      const min = new Date(today);
      min.setFullYear(min.getFullYear() - 150);
      if (dobDay < calendar(min)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: t('patients.patientDialog.validation.dateOfBirthInvalid'),
          path: ['dateOfBirth']
        });
      }
    });
}

export type PatientFormSchema = z.infer<
  ReturnType<typeof createPatientFormSchema>
>;
