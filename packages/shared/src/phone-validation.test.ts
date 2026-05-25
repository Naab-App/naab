import { describe, expect, it } from 'vitest';
import {
  normalizePhoneCandidate,
  normalizePhoneForSubmission,
  validatePhone,
} from './phone-validation';

describe('normalizePhoneCandidate', () => {
  it('converts local Palestinian mobile numbers to international format', () => {
    expect(normalizePhoneCandidate('0591234567')).toBe('+970591234567');
    expect(normalizePhoneCandidate('059 123 4567')).toBe('+970591234567');
    expect(normalizePhoneCandidate('059-123-4567')).toBe('+970591234567');
  });

  it('converts local Israeli mobile numbers to international format', () => {
    expect(normalizePhoneCandidate('0522345678')).toBe('+972522345678');
  });

  it('accepts international numbers with missing plus prefix', () => {
    expect(normalizePhoneCandidate('970591234567')).toBe('+970591234567');
  });

  it('keeps already-international numbers normalized', () => {
    expect(normalizePhoneCandidate('+970591234567')).toBe('+970591234567');
    expect(normalizePhoneCandidate('+972 53 123 4567')).toBe('+972531234567');
  });
});

describe('validatePhone', () => {
  it('accepts local mobile numbers after auto-normalization', () => {
    expect(validatePhone('0591234567').valid).toBe(true);
    expect(normalizePhoneForSubmission('0591234567')).toBe('+970591234567');
  });
});
