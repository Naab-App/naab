import { createPhoneSchema } from '@/schemas/common/phone';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createEditPatientFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string({
        message: t('patients.addPatientDialog.validation.nameRequired')
      })
      .min(1, {
        message: t('patients.addPatientDialog.validation.nameRequired')
      })
      .min(3, { message: t('patients.addPatientDialog.validation.nameMin') })
      .max(100, { message: t('patients.addPatientDialog.validation.nameMax') }),
    phone: createPhoneSchema({
      invalidMessage: t('patients.addPatientDialog.validation.phoneInvalid')
    }),
    gender: z.enum(['male', 'female']).nullable().optional(),
    dateOfBirth: z.date().nullable().optional()
  });
}

export type EditPatientDialogFormSchema = z.infer<
  ReturnType<typeof createEditPatientFormSchema>
>;
