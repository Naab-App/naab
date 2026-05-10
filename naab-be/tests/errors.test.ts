import { ConvexError } from 'convex/values';
import { describe, expect, test } from 'vitest';
import {
  AppError,
  ERROR_CODES,
  type ErrorCode,
  isAppError,
  isAppErrorWithCode
} from '../convex/lib/errors';

describe('AppError', () => {
  test('is an instance of AppError, ConvexError and Error', () => {
    const error = new AppError(ERROR_CODES.UNAUTHENTICATED);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(ConvexError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AppError');
  });

  test('exposes the code via both `code` and `data.code`', () => {
    const error = new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);

    expect(error.code).toBe(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    expect(error.data.code).toBe(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  });

  test('payload contains only the code — no message or details leaked', () => {
    const error = new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);

    expect(error.data).toEqual({ code: 'NOT_A_CLINIC_MEMBER' });
    expect(Object.keys(error.data)).toEqual(['code']);
  });

  test('every code in the catalog round-trips through a thrown AppError', () => {
    const codes = Object.values(ERROR_CODES) as ErrorCode[];

    expect(codes.length).toBeGreaterThan(0);

    for (const code of codes) {
      try {
        throw new AppError(code);
      } catch (caught) {
        expect(isAppError(caught)).toBe(true);
        expect(isAppErrorWithCode(caught, code)).toBe(true);
      }
    }
  });

  test('catalog values match their keys (no accidental renames)', () => {
    for (const [key, value] of Object.entries(ERROR_CODES)) {
      expect(value).toBe(key);
    }
  });
});

describe('isAppError', () => {
  test('returns true for an AppError', () => {
    expect(isAppError(new AppError(ERROR_CODES.INTERNAL))).toBe(true);
  });

  test('returns false for a plain Error', () => {
    expect(isAppError(new Error('oops'))).toBe(false);
  });

  test('returns false for a ConvexError that is not an AppError', () => {
    expect(isAppError(new ConvexError('raw string'))).toBe(false);
    expect(isAppError(new ConvexError({ foo: 'bar' }))).toBe(false);
    expect(isAppError(new ConvexError({ code: 'NOT_A_REAL_CODE' }))).toBe(
      false
    );
  });

  test('returns false for non-error values', () => {
    expect(isAppError(null)).toBe(false);
    expect(isAppError(undefined)).toBe(false);
    expect(isAppError('UNAUTHENTICATED')).toBe(false);
    expect(isAppError({ code: 'UNAUTHENTICATED' })).toBe(false);
  });
});

describe('isAppErrorWithCode', () => {
  test('narrows errors by code', () => {
    const error: unknown = new AppError(ERROR_CODES.ROLE_NOT_FOUND);

    expect(isAppErrorWithCode(error, ERROR_CODES.ROLE_NOT_FOUND)).toBe(true);
    expect(isAppErrorWithCode(error, ERROR_CODES.CLINIC_NOT_FOUND)).toBe(false);
  });

  test('returns false for non-AppError values regardless of code', () => {
    expect(isAppErrorWithCode(new Error('x'), ERROR_CODES.INTERNAL)).toBe(
      false
    );
    expect(isAppErrorWithCode(null, ERROR_CODES.INTERNAL)).toBe(false);
  });
});
