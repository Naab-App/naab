import { i18n } from '@/integrations/i18n';
import z from 'zod';

export const formSchema = z.object({
  name: z
    .string({ message: i18n.t('signUp.validation.nameRequired') })
    .min(1, { message: i18n.t('signUp.validation.nameRequired') }),
  email: z
    .string({ message: i18n.t('signUp.validation.emailRequired') })
    .min(1, { message: i18n.t('signUp.validation.emailRequired') })
    .email({ message: i18n.t('signUp.validation.emailInvalid') }),
  password: z
    .string({ message: i18n.t('signUp.validation.passwordRequired') })
    .min(1, { message: i18n.t('signUp.validation.passwordRequired') })
});

export type SignUpFormSchema = z.infer<typeof formSchema>;
