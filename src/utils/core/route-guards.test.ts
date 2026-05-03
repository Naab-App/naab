import { describe, expect, mock, test } from 'bun:test';

mock.module('sonner', () => ({
  toast: {
    error: () => undefined
  }
}));

describe('route guard entry points', () => {
  test('exposes route-group guard helpers', async () => {
    const {
      guardAuthRoute,
      guardProtectedAppRoute,
      guardWaitlistRoute
    } = await import('@/utils/core/route-guards');

    expect(typeof guardAuthRoute).toBe('function');
    expect(typeof guardProtectedAppRoute).toBe('function');
    expect(typeof guardWaitlistRoute).toBe('function');
  });

  test('redirects away from waitlist when waitlist bypass is active', async () => {
    const { guardWaitlistRoute } = await import('@/utils/core/route-guards');

    expect(() => guardWaitlistRoute()).toThrow();
  });
});
