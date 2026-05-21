import { ERROR_CODES, type ErrorCode } from './errors';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_DIGIT_RE = /\d/;
export const PASSWORD_SPECIAL_SYMBOL_RE = /[\p{P}\p{S}_]/u;

export type PasswordValidationFailure =
  | 'too_short'
  | 'too_long'
  | 'missing_number'
  | 'missing_special_symbol';

export function getPasswordValidationFailure(
  password: string
): PasswordValidationFailure | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return 'too_short';
  }

  if (password.length > PASSWORD_MAX_LENGTH) {
    return 'too_long';
  }

  if (!PASSWORD_DIGIT_RE.test(password)) {
    return 'missing_number';
  }

  if (!PASSWORD_SPECIAL_SYMBOL_RE.test(password)) {
    return 'missing_special_symbol';
  }

  return null;
}

export function isPasswordValid(password: string): boolean {
  return getPasswordValidationFailure(password) === null;
}

export function passwordValidationFailureToErrorCode(
  failure: PasswordValidationFailure
): ErrorCode {
  switch (failure) {
    case 'too_short':
      return ERROR_CODES.PASSWORD_TOO_SHORT;
    case 'too_long':
      return ERROR_CODES.PASSWORD_TOO_LONG;
    case 'missing_number':
      return ERROR_CODES.PASSWORD_REQUIRES_NUMBER;
    case 'missing_special_symbol':
      return ERROR_CODES.PASSWORD_REQUIRES_SPECIAL_SYMBOL;
  }
}
export const VERIFICATION_CODE_LENGTH = 5;
export const SAVED_FILTER_NAME_MAX_LENGTH = 20;
export const DISPLAY_NAME_MIN_LENGTH = 2;
export const DISPLAY_NAME_MAX_LENGTH = 100;
export const PERSON_NAME_MIN_LENGTH = 2;
export const PERSON_NAME_MAX_LENGTH = 50;
export const AMOUNT_MAX = 99_999;
export const TREATMENT_NAME_MAX_LENGTH = 120;
export const TREATMENT_PRICE_MAX = AMOUNT_MAX;
export const TREATMENT_SORT_ORDER_MAX = AMOUNT_MAX;
export const BRANCH_ADDRESS_MAX_LENGTH = 200;

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value);
}

export function normalizeEmailAddress(value: string): string {
  return value.trim().toLowerCase();
}
