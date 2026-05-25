import { isValidPhoneNumber, parsePhoneNumber } from 'libphonenumber-js/mobile';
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

const IL_PS_REGIONS = ['PS', 'IL'] as const;

function compactPhoneInput(phone: string): string {
  return phone.trim().replace(/[\s-]/g, '');
}

function tryParseIsraelPalestineNationalPhone(phone: string): string | undefined {
  for (const region of IL_PS_REGIONS) {
    try {
      const parsed = parsePhoneNumber(phone, region);
      if (parsed && isValidPhoneNumber(parsed.number)) {
        return parsed.number;
      }
    } catch {
      // Try the next region.
    }
  }

  return undefined;
}

export function normalizePhoneCandidate(phone: string): string {
  const compact = compactPhoneInput(phone);
  if (!compact) {
    return compact;
  }

  if (compact.startsWith('+')) {
    return normalizeIsraelPalestinePhone(compact).replace(/\s/g, '');
  }

  if (/^97[02]\d+$/.test(compact)) {
    const international = `+${compact}`;
    if (isValidPhoneNumber(international)) {
      return international;
    }
  }

  const parsedNational = tryParseIsraelPalestineNationalPhone(compact);
  if (parsedNational) {
    return parsedNational;
  }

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
