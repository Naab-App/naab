import { createPhoneSchema } from '@/schemas/common/phone';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createPatientFormSchema(t: TFunction) {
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
    phone: createPhoneSchema({
      invalidMessage: t('patients.patientDialog.validation.phoneInvalid')
    }),
    gender: z.enum(['male', 'female']).nullable().optional(),
    age: z.coerce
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
