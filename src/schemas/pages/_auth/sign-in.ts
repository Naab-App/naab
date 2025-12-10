import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  email: z
    .string({ message: i18n.t('signIn.validation.emailRequired') })
    .min(1, { message: i18n.t('signIn.validation.emailRequired') })
    .email({ message: i18n.t('signIn.validation.emailInvalid') }),
  password: z
    .string({ message: i18n.t('signIn.validation.passwordRequired') })
    .min(1, { message: i18n.t('signIn.validation.passwordRequired') })
});

export type SignInFormSchema = z.infer<typeof formSchema>;
