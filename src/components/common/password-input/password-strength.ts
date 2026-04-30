export type PasswordStrengthRuleId =
  | 'minLength'
  | 'numbers'
  | 'specialSymbols';

const DIGIT_RE = /\d/;
/** Punctuation, symbols, and underscore (common “special character” in passwords). */
export const PASSWORD_SPECIAL_SYMBOL_RE = /[\p{P}\p{S}_]/u;
const MIN_LENGTH = 8;

export function getPasswordStrengthState(password: string): Record<
  PasswordStrengthRuleId,
  boolean
> {
  return {
    minLength: password.length >= MIN_LENGTH,
    numbers: DIGIT_RE.test(password),
    specialSymbols: PASSWORD_SPECIAL_SYMBOL_RE.test(password)
  };
}
