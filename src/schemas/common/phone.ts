import { z } from 'zod';

import { COUNTRIES, type Country } from '@/constants/common/countries';

export interface PhoneValidationConfig {
  countryCode: string;
  minLength: number;
  maxLength: number;
}

const COUNTRY_PHONE_CONFIG: Record<string, { minLength: number; maxLength: number }> = {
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

export function getPhoneConfigForCountry(countryCode: string): { minLength: number; maxLength: number } {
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
  errorParams?: Record<string, number>;
}

export function validatePhoneWithCountry(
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

  const cleanPhone = phone.replace(/\s/g, '');

  if (!/^\+/.test(cleanPhone)) {
    return { valid: false, errorKey: 'validation.phoneMustStartWithPlus' };
  }

  const country = findCountryByDialCode(cleanPhone);
  if (!country) {
    return { valid: false, errorKey: 'validation.phoneInvalidCountryCode' };
  }

  const localNumber = cleanPhone.slice(country.dialCode.length);

  if (!/^\d+$/.test(localNumber)) {
    return { valid: false, errorKey: 'validation.phoneOnlyDigits' };
  }

  const config = getPhoneConfigForCountry(country.code);

  if (localNumber.length < config.minLength) {
    return {
      valid: false,
      errorKey: 'validation.phoneTooShort',
      errorParams: { min: config.minLength }
    };
  }

  if (localNumber.length > config.maxLength) {
    return {
      valid: false,
      errorKey: 'validation.phoneTooLong',
      errorParams: { max: config.maxLength }
    };
  }

  return { valid: true };
}

export function createPhoneSchema(options: {
  required?: boolean;
  invalidMessage: string;
}) {
  const isRequired = options.required ?? false;

  if (isRequired) {
    return z
      .string()
      .min(1)
      .refine(
        (value) => validatePhoneWithCountry(value, { required: true }).valid,
        { message: options.invalidMessage }
      );
  }

  return z
    .string()
    .optional()
    .refine(
      (value) => {
        if (!value || value.trim() === '') return true;
        return validatePhoneWithCountry(value).valid;
      },
      { message: options.invalidMessage }
    );
}
