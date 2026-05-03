import { describe, expect, test } from 'bun:test';
import { getRouteType } from '@/constants/core/route-config';

describe('route config', () => {
  test('resolves representative route types', () => {
    expect(getRouteType('/waitlist')).toBe('public');
    expect(getRouteType('/iamadmin')).toBe('public');
    expect(getRouteType('/sign-in')).toBe('guest');
    expect(getRouteType('/create-clinic')).toBe('setup');
    expect(getRouteType('/patients')).toBe('protected');
  });

  test('resolves dynamic app routes through route patterns', () => {
    expect(getRouteType('/patients/j97cvnf9d7s20p4f8m2q8w6w9x7nabc1')).toBe(
      'protected'
    );
    expect(getRouteType('/staff/j97cvnf9d7s20p4f8m2q8w6w9x7nabc1')).toBe(
      'protected'
    );
    expect(
      getRouteType('/stock/j97cvnf9d7s20p4f8m2q8w6w9x7nabc1/edit')
    ).toBe('protected');
  });

  test('defaults unknown routes to protected', () => {
    expect(getRouteType('/exports')).toBe('protected');
  });
});
