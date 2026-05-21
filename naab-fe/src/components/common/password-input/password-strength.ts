import {
  PASSWORD_DIGIT_RE,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_SYMBOL_RE
} from '@naab/shared/validation';

export type PasswordStrengthRuleId = 'minLength' | 'numbers' | 'specialSymbols';

export function getPasswordStrengthState(
  password: string
): Record<PasswordStrengthRuleId, boolean> {
  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    numbers: PASSWORD_DIGIT_RE.test(password),
    specialSymbols: PASSWORD_SPECIAL_SYMBOL_RE.test(password)
  };
}
