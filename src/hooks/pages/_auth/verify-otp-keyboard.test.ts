import { describe, expect, test } from 'bun:test';
import {
  isOtpSlotReachable,
  resolveOtpBackspaceChange
} from './verify-otp-keyboard';

describe('resolveOtpBackspaceChange', () => {
  test('deletes the current digit when the current slot is filled', () => {
    expect(
      resolveOtpBackspaceChange({
        otpSlots: ['1', '2', '3', '4', '', ''],
        cursorIndex: 1,
        otpLength: 6
      })
    ).toEqual({
      otpSlots: ['1', '', '3', '4', '', ''],
      cursorIndex: 1
    });
  });

  test('deletes the previous digit and moves back when the current slot is empty', () => {
    expect(
      resolveOtpBackspaceChange({
        otpSlots: ['1', '2', '3', '', '', ''],
        cursorIndex: 3,
        otpLength: 6
      })
    ).toEqual({
      otpSlots: ['1', '2', '', '', '', ''],
      cursorIndex: 2
    });
  });

  test('does nothing when the otp is empty and cursor is at the start', () => {
    expect(
      resolveOtpBackspaceChange({
        otpSlots: ['', '', '', '', '', ''],
        cursorIndex: 0,
        otpLength: 6
      })
    ).toBeNull();
  });
});

describe('isOtpSlotReachable', () => {
  test('allows every slot in the otp range', () => {
    expect(isOtpSlotReachable({ index: 0, otpLength: 5 })).toBe(true);
    expect(isOtpSlotReachable({ index: 2, otpLength: 5 })).toBe(true);
    expect(isOtpSlotReachable({ index: 4, otpLength: 5 })).toBe(true);
  });

  test('blocks slots outside the otp range', () => {
    expect(isOtpSlotReachable({ index: -1, otpLength: 5 })).toBe(false);
    expect(isOtpSlotReachable({ index: 5, otpLength: 5 })).toBe(false);
  });
});
