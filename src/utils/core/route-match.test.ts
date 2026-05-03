import { describe, expect, test } from 'bun:test';
import { isAppRouteMatch, isAuthRouteMatch } from '@/utils/core/route-match';

describe('route match helpers', () => {
  test('matches app route ids', () => {
    expect(isAppRouteMatch('/_app')).toBe(true);
    expect(isAppRouteMatch('/_app/dashboard')).toBe(true);
    expect(isAppRouteMatch('/_auth/sign-in')).toBe(false);
  });

  test('matches auth route ids', () => {
    expect(isAuthRouteMatch('/_auth')).toBe(true);
    expect(isAuthRouteMatch('/_auth/sign-in')).toBe(true);
    expect(isAuthRouteMatch('/_app/dashboard')).toBe(false);
  });
});
