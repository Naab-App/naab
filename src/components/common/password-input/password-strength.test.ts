import { describe, expect, test } from 'bun:test';
import { getPasswordStrengthState } from '@/components/common/password-input/password-strength';

describe('getPasswordStrengthState', () => {
  test('empty string has no rules satisfied', () => {
    expect(getPasswordStrengthState('')).toEqual({
      minLength: false,
      numbers: false,
      specialSymbols: false
    });
  });

  test('detects number', () => {
    expect(getPasswordStrengthState('1').numbers).toBe(true);
    expect(getPasswordStrengthState('a').numbers).toBe(false);
  });

  test('detects special symbol', () => {
    expect(getPasswordStrengthState('a!').specialSymbols).toBe(true);
    expect(getPasswordStrengthState('a_b').specialSymbols).toBe(true);
    expect(getPasswordStrengthState('abc').specialSymbols).toBe(false);
  });

  test('min length 8 chars', () => {
    expect(getPasswordStrengthState('1234567').minLength).toBe(false);
    expect(getPasswordStrengthState('12345678').minLength).toBe(true);
  });

  test('all satisfied for typical password', () => {
    expect(getPasswordStrengthState('abcdef1!')).toEqual({
      minLength: true,
      numbers: true,
      specialSymbols: true
    });
  });
});
