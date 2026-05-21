import { z } from 'zod';
import {
  normalizePhoneForSubmission,
  validatePhone
} from '@naab/shared/phone';
import { findCountryByDialCode } from '@/constants/common/countries';

export {
  findCountryByDialCode,
  normalizePhoneForSubmission,
  validatePhone
};

export function createPhoneSchema(options: {
  required?: boolean;
  invalidMessage: string;
  requiredMessage?: string;
}) {
  const isRequired = options.required ?? false;
  const { invalidMessage, requiredMessage } = options;

  if (isRequired) {
    return z
      .string()
      .trim()
      .min(1, { message: requiredMessage ?? invalidMessage })
      .refine((v) => validatePhone(v, { required: true }).valid, {
        message: invalidMessage
      })
      .transform((v) => normalizePhoneForSubmission(v) ?? '');
  }

  return z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || validatePhone(v).valid, { message: invalidMessage })
    .transform((v) => (v ? normalizePhoneForSubmission(v) : undefined));
}
