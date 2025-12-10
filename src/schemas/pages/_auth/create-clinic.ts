import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  clinicName: z
    .string({ message: i18n.t('createClinic.validation.clinicNameRequired') })
    .min(1, { message: i18n.t('createClinic.validation.clinicNameRequired') })
    .min(3, { message: i18n.t('createClinic.validation.clinicNameMin') })
    .max(50, { message: i18n.t('createClinic.validation.clinicNameMax') })
});

export type CreateClinicFormSchema = z.infer<typeof formSchema>;
