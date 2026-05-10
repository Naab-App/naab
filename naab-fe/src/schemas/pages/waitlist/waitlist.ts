import type { TFunction } from 'i18next';
import z from 'zod';

const NAME_MAX = 100;
const EMAIL_MAX = 320;

export function createWaitlistFormSchema(t: TFunction) {
  return z.object({
    firstName: z
      .string()
      .trim()
      .max(NAME_MAX, { message: t('waitlist.validation.firstNameMaxLength') }),
    lastName: z
      .string()
      .trim()
      .max(NAME_MAX, { message: t('waitlist.validation.lastNameMaxLength') }),
    email: z
      .string({ message: t('waitlist.validation.emailRequired') })
      .trim()
      .min(1, { message: t('waitlist.validation.emailRequired') })
      .email({ message: t('waitlist.validation.emailInvalid') })
      .max(EMAIL_MAX, { message: t('waitlist.validation.emailMaxLength') })
  });
}

export type WaitlistFormSchema = z.infer<
  ReturnType<typeof createWaitlistFormSchema>
>;
