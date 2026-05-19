import { isValidPhoneNumber } from 'libphonenumber-js/mobile';
import { z } from 'zod';
import { COUNTRIES, type Country } from '@/constants/common/countries';
import { normalizeIsraelPalestinePhone } from '@/utils/common/normalize-israel-palestine-phone';


export function findCountryByDialCode(fullPhone: string): Country | undefined {
  const sortedCountries = [...COUNTRIES].sort(
    (a, b) => b.dialCode.length - a.dialCode.length
  );

  return sortedCountries.find((c) => fullPhone.startsWith(c.dialCode));
}

interface PhoneValidationResult {
  valid: boolean;
  errorKey?: string;
}

export function normalizePhoneForSubmission(
  phone: string | null | undefined
): string | undefined {
  const trimmed = phone?.trim();
  if (!trimmed) {
    return undefined;
  }

  return normalizeIsraelPalestinePhone(trimmed).replace(/\s/g, '');
}

export function validatePhone(
  phone: string,
  options?: { required?: boolean }
): PhoneValidationResult {
  const isRequired = options?.required ?? false;

  if (!phone || phone.trim() === '') {
    if (isRequired) {
      return { valid: false, errorKey: 'validation.phoneRequired' };
    }

    return { valid: true };
  }

  const candidate = normalizeIsraelPalestinePhone(phone).replace(/\s/g, '');

  if (
    !isRequired &&
    COUNTRIES.some((country) => country.dialCode === candidate)
  ) {
    return { valid: true };
  }

  if (!/^\+/.test(candidate)) {
    return { valid: false, errorKey: 'validation.phoneMustStartWithPlus' };
  }

  if (!isValidPhoneNumber(candidate)) {
    return { valid: false, errorKey: 'validation.phoneInvalid' };
  }

  return { valid: true };
}

export function createPhoneSchema(options: {
  required?: boolean;
  invalidMessage: string;
  requiredMessage?: string;
}) {
  const isRequired = options.required ?? false;

  if (isRequired) {
    return z
      .string()
      .trim()
      .min(1, {
        message: options.requiredMessage ?? options.invalidMessage
      })
      .refine((value) => validatePhone(value, { required: true }).valid, {
        message: options.invalidMessage
      })
      .transform((value) => normalizePhoneForSubmission(value) ?? '');
  }

  return z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => {
        if (!value) return true;

        return validatePhone(value).valid;
      },
      { message: options.invalidMessage }
    )
    .transform((value) => {
      if (!value || value === '') return undefined;

      return normalizePhoneForSubmission(value);
    });
}
