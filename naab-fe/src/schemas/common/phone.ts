import { normalizePhoneForSubmission, validatePhone } from '@naab/shared/phone';
import { z } from 'zod';

export function createPhoneSchema(options: { invalidMessage: string }) {
  const { invalidMessage } = options;

  return z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || validatePhone(v).valid, { message: invalidMessage })
    .transform((v) => (v ? normalizePhoneForSubmission(v) : undefined));
}
