import { createPhoneSchema } from '@/schemas/common/phone';
import type { TFunction } from 'i18next';
import z from 'zod';

export function createAddPatientFormSchema(t: TFunction) {
  return z.object({
    name: z
      .string({
        message: t('patients.addPatientDialog.validation.nameRequired')
      })
      .trim()
      .min(1, {
        message: t('patients.addPatientDialog.validation.nameRequired')
      })
      .min(3, { message: t('patients.addPatientDialog.validation.nameMin') })
      .max(100, { message: t('patients.addPatientDialog.validation.nameMax') }),
    age: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val || val.trim() === '') return true;
          const num = Number(val);

          return !Number.isNaN(num) && Number.isInteger(num);
        },
        { message: t('patients.addPatientDialog.validation.ageInvalid') }
      )
      .refine(
        (val) => {
          if (!val || val.trim() === '') return true;
          const num = Number(val);

          return num >= 0;
        },
        { message: t('patients.addPatientDialog.validation.ageMin') }
      )
      .refine(
        (val) => {
          if (!val || val.trim() === '') return true;
          const num = Number(val);

          return num <= 150;
        },
        { message: t('patients.addPatientDialog.validation.ageMax') }
      ),
    phone: createPhoneSchema({
      invalidMessage: t('patients.addPatientDialog.validation.phoneInvalid')
    }),
    gender: z.enum(['male', 'female']).nullable().optional(),
    dentitionType: z.enum(['adult', 'child']).optional(),
    dateOfBirth: z.date().nullable().optional()
  });
}

export type AddPatientDialogFormSchema = z.infer<
  ReturnType<typeof createAddPatientFormSchema>
>;
