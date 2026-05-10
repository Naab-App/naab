import { isValidPhoneNumber } from 'libphonenumber-js/mobile';
import { z } from 'zod';
import { COUNTRIES, type Country } from '@/constants/common/countries';
import { normalizeIsraelPalestinePhone } from '@/utils/common/normalize-israel-palestine-phone';

export interface PhoneValidationConfig {
  countryCode: string;
  minLength: number;
  maxLength: number;
}

const COUNTRY_PHONE_CONFIG: Record<
  string,
  { minLength: number; maxLength: number }
> = {
  PS: { minLength: 9, maxLength: 10 },
  SA: { minLength: 9, maxLength: 9 },
  AE: { minLength: 9, maxLength: 9 },
  EG: { minLength: 10, maxLength: 11 },
  JO: { minLength: 9, maxLength: 9 },
  KW: { minLength: 8, maxLength: 8 },
  BH: { minLength: 8, maxLength: 8 },
  QA: { minLength: 8, maxLength: 8 },
  OM: { minLength: 8, maxLength: 8 },
  YE: { minLength: 9, maxLength: 9 },
  IQ: { minLength: 10, maxLength: 10 },
  SY: { minLength: 9, maxLength: 9 },
  LB: { minLength: 7, maxLength: 8 },
  IL: { minLength: 9, maxLength: 10 },
  US: { minLength: 10, maxLength: 10 },
  CA: { minLength: 10, maxLength: 10 },
  GB: { minLength: 10, maxLength: 11 },
  DE: { minLength: 10, maxLength: 11 },
  FR: { minLength: 9, maxLength: 9 },
  IT: { minLength: 9, maxLength: 10 },
  ES: { minLength: 9, maxLength: 9 },
  TR: { minLength: 10, maxLength: 10 },
  IN: { minLength: 10, maxLength: 10 },
  PK: { minLength: 10, maxLength: 10 },
  AU: { minLength: 9, maxLength: 9 },
  NZ: { minLength: 9, maxLength: 10 },
  JP: { minLength: 10, maxLength: 11 },
  KR: { minLength: 10, maxLength: 11 },
  CN: { minLength: 11, maxLength: 11 },
  RU: { minLength: 10, maxLength: 10 },
  BR: { minLength: 10, maxLength: 11 },
  MX: { minLength: 10, maxLength: 10 },
  ZA: { minLength: 9, maxLength: 9 }
};

const DEFAULT_PHONE_CONFIG = { minLength: 7, maxLength: 15 };

export function getPhoneConfigForCountry(countryCode: string): {
  minLength: number;
  maxLength: number;
} {
  return COUNTRY_PHONE_CONFIG[countryCode] ?? DEFAULT_PHONE_CONFIG;
}

export function findCountryByDialCode(fullPhone: string): Country | undefined {
  const sortedCountries = [...COUNTRIES].sort(
    (a, b) => b.dialCode.length - a.dialCode.length
  );

  return sortedCountries.find((c) => fullPhone.startsWith(c.dialCode));
}

export interface PhoneValidationResult {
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
