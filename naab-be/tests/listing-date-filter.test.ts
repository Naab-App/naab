import { describe, expect, test } from 'vitest';
import { matchesDateRule } from '@naab/shared/listing';

describe('matchesDateRule — date-only calendar bounds', () => {
  const afternoon = '2024-05-20T15:30:00.000Z';
  const nextDayStart = '2024-05-21T00:00:00.000Z';
  const filterDay = '2024-05-20';

  test('lte includes same-day afternoon timestamps', () => {
    expect(matchesDateRule(afternoon, 'lte', filterDay)).toBe(true);
  });

  test('lte excludes timestamps on the next calendar day', () => {
    expect(matchesDateRule(nextDayStart, 'lte', filterDay)).toBe(false);
  });

  test('gte includes same-day afternoon timestamps', () => {
    expect(matchesDateRule(afternoon, 'gte', filterDay)).toBe(true);
  });

  test('gt excludes timestamps still on the filter day', () => {
    expect(matchesDateRule(afternoon, 'gt', filterDay)).toBe(false);
    expect(matchesDateRule(nextDayStart, 'gt', filterDay)).toBe(true);
  });

  test('lt excludes timestamps on or after the filter day start', () => {
    expect(matchesDateRule(afternoon, 'lt', filterDay)).toBe(false);
    expect(matchesDateRule('2024-05-19T23:59:59.999Z', 'lt', filterDay)).toBe(
      true
    );
  });

  test('eq compares calendar day tokens for ISO timestamps', () => {
    expect(matchesDateRule(afternoon, 'eq', filterDay)).toBe(true);
    expect(matchesDateRule(afternoon, 'neq', filterDay)).toBe(false);
  });

  test('full timestamp expected values keep instant comparison', () => {
    const threshold = '2024-05-20T12:00:00.000Z';

    expect(matchesDateRule(afternoon, 'gt', threshold)).toBe(true);
    expect(matchesDateRule(afternoon, 'lte', threshold)).toBe(false);
  });
});
