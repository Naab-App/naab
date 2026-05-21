import {
  normalizePhoneForSubmission,
  phoneValidationErrorKeyToErrorCode,
  validatePhone,
} from '@naab/shared/phone';
import { AppError } from '../lib/errors';

export function normalizeOptionalPhone(
  value: string | null | undefined,
  options?: { required?: boolean },
): string | undefined {
  if (value === null || value === undefined) {
    if (options?.required) {
      throw new AppError(phoneValidationErrorKeyToErrorCode('validation.phoneRequired'));
    }

    return undefined;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    if (options?.required) {
      throw new AppError(phoneValidationErrorKeyToErrorCode('validation.phoneRequired'));
    }

    return undefined;
  }

  const validation = validatePhone(trimmed, options);
  if (!validation.valid) {
    throw new AppError(
      phoneValidationErrorKeyToErrorCode(
        validation.errorKey ?? 'validation.phoneInvalid',
      ),
    );
  }

  return normalizePhoneForSubmission(trimmed);
}
