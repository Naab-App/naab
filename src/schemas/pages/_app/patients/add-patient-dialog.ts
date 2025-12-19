import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  name: z
    .string({ message: i18n.t('patients.addPatientDialog.validation.nameRequired') })
    .min(1, { message: i18n.t('patients.addPatientDialog.validation.nameRequired') })
    .min(3, { message: i18n.t('patients.addPatientDialog.validation.nameMin') })
    .max(100, { message: i18n.t('patients.addPatientDialog.validation.nameMax') }),
  phone: z
    .string()
    .optional()
    .refine(
      (value) => !value || /^\+?[1-9]\d{1,14}$/.test(value),
      {
        message: i18n.t('patients.addPatientDialog.validation.phoneInvalid')
      }
    )
});

export type AddPatientDialogFormSchema = z.infer<typeof formSchema>;


