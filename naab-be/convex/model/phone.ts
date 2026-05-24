import {
  normalizePhoneForSubmission,
  phoneValidationErrorKeyToErrorCode,
  validatePhone,
} from '@naab/shared/phone';
import { AppError } from '../lib/errors';

export function normalizeOptionalPhone(
  value: string | null | undefined,
): string | undefined {
  const trimmed = value?.trim() ?? '';
  const validation = validatePhone(trimmed);
  if (!validation.valid) {
    throw new AppError(
      phoneValidationErrorKeyToErrorCode(
        validation.errorKey ?? 'validation.phoneInvalid',
      ),
    );
  }

  return normalizePhoneForSubmission(trimmed);
}
