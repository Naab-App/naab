import { isValidPhoneNumber } from 'libphonenumber-js/mobile';
import { ERROR_CODES, type ErrorCode } from './errors';
import { normalizeIsraelPalestinePhone } from './phone-normalize';
import { isPhoneDialCodeOnlyCandidate } from './phone-country-rows';

export type PhoneValidationErrorKey =
  | 'validation.phoneRequired'
  | 'validation.phoneMustStartWithPlus'
  | 'validation.phoneInvalid';

export interface PhoneValidationResult {
  valid: boolean;
  errorKey?: PhoneValidationErrorKey;
}

export function normalizePhoneCandidate(phone: string): string {
  return normalizeIsraelPalestinePhone(phone).replace(/\s/g, '');
}

export function normalizePhoneForSubmission(
  phone: string | null | undefined
): string | undefined {
  const trimmed = phone?.trim();

  return trimmed ? normalizePhoneCandidate(trimmed) : undefined;
}

export function validatePhone(
  phone: string,
  options?: { required?: boolean }
): PhoneValidationResult {
  const isRequired = options?.required ?? false;
  if (!phone.trim()) {
    return isRequired
      ? { valid: false, errorKey: 'validation.phoneRequired' }
      : { valid: true };
  }

  const candidate = normalizePhoneCandidate(phone);
  if (!isRequired && isPhoneDialCodeOnlyCandidate(candidate)) {
    return { valid: true };
  }

  if (!candidate.startsWith('+')) {
    return { valid: false, errorKey: 'validation.phoneMustStartWithPlus' };
  }

  return isValidPhoneNumber(candidate)
    ? { valid: true }
    : { valid: false, errorKey: 'validation.phoneInvalid' };
}

export function phoneValidationErrorKeyToErrorCode(
  errorKey: PhoneValidationErrorKey
): ErrorCode {
  return errorKey === 'validation.phoneRequired'
    ? ERROR_CODES.PHONE_REQUIRED
    : ERROR_CODES.PHONE_INVALID;
}
