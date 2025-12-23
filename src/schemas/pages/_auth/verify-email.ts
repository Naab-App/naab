import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const OTP_LENGTH = 5;

export const formSchema = z.object({
  code: z
    .string({ message: i18n.t('verifyEmail.validation.codeRequired') })
    .length(OTP_LENGTH, {
      message: i18n.t('verifyEmail.validation.codeLength')
    })
    .regex(/^[0-9]+$/, {
      message: i18n.t('verifyEmail.validation.codeNumeric')
    })
});

export type VerifyEmailFormSchema = z.infer<typeof formSchema>;
