import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  pin: z
    .string({ message: i18n.t('enterPin.validation.pinRequired') })
    .length(4, { message: i18n.t('enterPin.validation.pinLength') })
    .regex(/^[0-9]+$/, { message: i18n.t('enterPin.validation.pinNumeric') })
});

export type EnterPinFormSchema = z.infer<typeof formSchema>;
