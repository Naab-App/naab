import { describe, expect, test } from 'bun:test';
import {
  isOtpSlotReachable,
  resolveOtpBackspaceChange
} from './verify-otp-keyboard';

describe('resolveOtpBackspaceChange', () => {
  test('deletes the current digit when the current slot is filled', () => {
    expect(
      resolveOtpBackspaceChange({
        code: '1234',
        cursorIndex: 1,
        otpLength: 6
      })
    ).toEqual({
      code: '134',
      cursorIndex: 1
    });
  });

  test('deletes the previous digit and moves back when the current slot is empty', () => {
    expect(
      resolveOtpBackspaceChange({
        code: '123',
        cursorIndex: 3,
        otpLength: 6
      })
    ).toEqual({
      code: '12',
      cursorIndex: 2
    });
  });

  test('does nothing when the otp is empty and cursor is at the start', () => {
    expect(
      resolveOtpBackspaceChange({
        code: '',
        cursorIndex: 0,
        otpLength: 6
      })
    ).toBeNull();
  });
});

describe('isOtpSlotReachable', () => {
  test('allows filled slots and the first empty slot', () => {
    expect(isOtpSlotReachable({ code: '123', index: 0, otpLength: 5 })).toBe(
      true
    );
    expect(isOtpSlotReachable({ code: '123', index: 2, otpLength: 5 })).toBe(
      true
    );
    expect(isOtpSlotReachable({ code: '123', index: 3, otpLength: 5 })).toBe(
      true
    );
  });

  test('blocks empty slots after the first empty slot', () => {
    expect(isOtpSlotReachable({ code: '123', index: 4, otpLength: 5 })).toBe(
      false
    );
  });

  test('allows the final slot when the otp is complete', () => {
    expect(isOtpSlotReachable({ code: '12345', index: 4, otpLength: 5 })).toBe(
      true
    );
  });
});
