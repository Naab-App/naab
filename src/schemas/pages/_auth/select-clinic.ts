import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  clinicId: z
    .string({ message: i18n.t('selectClinic.validation.clinicRequired') })
    .min(1, { message: i18n.t('selectClinic.validation.clinicRequired') })
});

export type SelectClinicFormSchema = z.infer<typeof formSchema>;
