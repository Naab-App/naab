import { describe, expect, test } from 'vitest';
import { PERMISSIONS } from './rbac';
import {
  adjustOutstandingCount,
  applyCommissionShare,
  buildCashFlowPeriods,
  computeMonthBoundsMs,
  computeOutstandingGross,
  computeOutstandingShare,
  formatMoneyAmount,
  getCommissionFraction,
  invoiceScopeFor,
  isTimestampInRange,
  parseMoneyAmount,
  parseOptionalDateRangeMs,
  pickCashFlowBucket,
  shouldAffectViewerStats,
  visitScopeFor
} from './financial-stats';

describe('parseMoneyAmount', () => {
  test('returns 0 for nullish and non-finite values', () => {
    expect(parseMoneyAmount(null)).toBe(0);
    expect(parseMoneyAmount(undefined)).toBe(0);
    expect(parseMoneyAmount('not-a-number')).toBe(0);
    expect(parseMoneyAmount(Number.NaN)).toBe(0);
    expect(parseMoneyAmount(Number.POSITIVE_INFINITY)).toBe(0);
  });

  test('parses numeric strings and numbers', () => {
    expect(parseMoneyAmount('12.5')).toBe(12.5);
    expect(parseMoneyAmount(42)).toBe(42);
  });
});

describe('formatMoneyAmount', () => {
  test('formats with two decimal places', () => {
    expect(formatMoneyAmount(10)).toBe('10.00');
    expect(formatMoneyAmount(10.5)).toBe('10.50');
    expect(formatMoneyAmount(10.556)).toBe('10.56');
  });
});

describe('commission math', () => {
  test('derives commission fraction from rate', () => {
    expect(getCommissionFraction(null)).toBe(0);
    expect(getCommissionFraction(undefined)).toBe(0);
    expect(getCommissionFraction(30)).toBe(0.3);
  });

  test('applies commission share to amounts', () => {
    expect(applyCommissionShare(100, 0.3)).toBe(30);
    expect(applyCommissionShare(0, 0.5)).toBe(0);
  });

  test('computes outstanding gross and share', () => {
    expect(computeOutstandingGross(100, 60)).toBe(40);
    expect(computeOutstandingGross(100, 120)).toBe(0);

    const withCommission = computeOutstandingShare(100, 60, 0.25);
    expect(withCommission.gross).toBe(40);
    expect(withCommission.share).toBe(10);
    expect(withCommission.countsTowardOutstanding).toBe(true);

    const zeroCommission = computeOutstandingShare(100, 60, 0);
    expect(zeroCommission.share).toBe(0);
    expect(zeroCommission.countsTowardOutstanding).toBe(false);

    const fullyPaid = computeOutstandingShare(100, 100, 0.5);
    expect(fullyPaid.gross).toBe(0);
    expect(fullyPaid.share).toBe(0);
    expect(fullyPaid.countsTowardOutstanding).toBe(false);
  });
});

describe('adjustOutstandingCount', () => {
  test('increments when crossing into outstanding', () => {
    expect(adjustOutstandingCount(3, false, true)).toBe(4);
  });

  test('decrements when crossing out of outstanding', () => {
    expect(adjustOutstandingCount(3, true, false)).toBe(2);
  });

  test('leaves count unchanged when outstanding state is unchanged', () => {
    expect(adjustOutstandingCount(3, true, true)).toBe(3);
    expect(adjustOutstandingCount(3, false, false)).toBe(3);
  });
});

describe('computeMonthBoundsMs', () => {
  test('returns calendar month bounds for UTC offset zero', () => {
    const referenceTimestamp = Date.UTC(2025, 4, 15, 12, 0, 0, 0);
    const bounds = computeMonthBoundsMs(referenceTimestamp, 0);

    expect(bounds.periodStart).toBe('2025-05-01');
    expect(bounds.periodEnd).toBe('2025-05-31');
    expect(bounds.startMs).toBe(Date.UTC(2025, 4, 1, 0, 0, 0, 0));
    expect(bounds.endMs).toBe(
      new Date(Date.UTC(2025, 5, 0, 23, 59, 59, 999)).getTime()
    );
  });

  test('shifts bounds by timezone offset minutes', () => {
    const referenceTimestamp = Date.UTC(2025, 4, 15, 12, 0, 0, 0);
    const offsetMinutes = 180;
    const bounds = computeMonthBoundsMs(referenceTimestamp, offsetMinutes);

    expect(bounds.startMs).toBe(
      Date.UTC(2025, 4, 1, 0, 0, 0, 0) + offsetMinutes * 60 * 1000
    );
    expect(bounds.endMs).toBe(
      new Date(Date.UTC(2025, 5, 0, 23, 59, 59, 999)).getTime() +
        offsetMinutes * 60 * 1000
    );
  });
});

describe('buildCashFlowPeriods and pickCashFlowBucket', () => {
  test('builds twelve weekly buckets ending at reference week', () => {
    const referenceTimestamp = Date.UTC(2025, 4, 15, 12, 0, 0, 0);
    const periods = buildCashFlowPeriods('weekly', referenceTimestamp);

    expect(periods).toHaveLength(12);
    expect(periods[periods.length - 1]!.startMs).toBeLessThanOrEqual(
      referenceTimestamp
    );
    expect(periods[periods.length - 1]!.endMs).toBeGreaterThanOrEqual(
      referenceTimestamp
    );
  });

  test('builds twelve monthly buckets ending at reference month', () => {
    const referenceTimestamp = Date.UTC(2025, 4, 15, 12, 0, 0, 0);
    const periods = buildCashFlowPeriods('monthly', referenceTimestamp);

    expect(periods).toHaveLength(12);
    expect(periods[periods.length - 1]!.periodStart).toBe('2025-05-01');
    expect(periods[periods.length - 1]!.periodEnd).toBe('2025-05-31');
  });

  test('places timestamps into the correct bucket', () => {
    const referenceTimestamp = Date.UTC(2025, 4, 15, 12, 0, 0, 0);
    const periods = buildCashFlowPeriods('monthly', referenceTimestamp);
    const currentBucket = periods[periods.length - 1]!;
    const midpoint = Math.floor(
      (currentBucket.startMs + currentBucket.endMs) / 2
    );

    expect(pickCashFlowBucket(periods, midpoint)).toBe(currentBucket);
    expect(pickCashFlowBucket(periods, currentBucket.startMs - 1)).toBe(
      periods[periods.length - 2] ?? null
    );
    expect(pickCashFlowBucket(periods, periods[0]!.startMs - 1)).toBeNull();
  });
});

describe('isTimestampInRange', () => {
  test('respects open-ended and closed ranges', () => {
    expect(isTimestampInRange(100, 50, 150)).toBe(true);
    expect(isTimestampInRange(49, 50, 150)).toBe(false);
    expect(isTimestampInRange(151, 50, 150)).toBe(false);
    expect(isTimestampInRange(100, null, 150)).toBe(true);
    expect(isTimestampInRange(100, 50, null)).toBe(true);
    expect(isTimestampInRange(100, null, null)).toBe(true);
  });
});

describe('parseOptionalDateRangeMs', () => {
  test('parses valid ISO dates and ignores empty values', () => {
    const range = parseOptionalDateRangeMs('2025-05-01', '2025-05-31');
    expect(range.startMs).toBe(Date.parse('2025-05-01'));
    expect(range.endMs).toBe(Date.parse('2025-05-31'));
    expect(parseOptionalDateRangeMs('', undefined)).toEqual({
      startMs: null,
      endMs: null
    });
    expect(parseOptionalDateRangeMs('invalid', '2025-05-01').startMs).toBeNull();
  });
});

describe('scope helpers', () => {
  test('invoiceScopeFor mirrors dentist scoped access rules', () => {
    expect(
      invoiceScopeFor({
        permissions: new Set(),
        dentistId: 'dentist-1',
        isOwner: true
      })
    ).toBe('all');

    expect(
      invoiceScopeFor({
        permissions: new Set([PERMISSIONS.OTHER_INVOICES_READ]),
        dentistId: null,
        isOwner: false
      })
    ).toBe('all');

    expect(
      invoiceScopeFor({
        permissions: new Set([PERMISSIONS.MY_INVOICES_READ]),
        dentistId: 'dentist-1',
        isOwner: false
      })
    ).toBe('own');

    expect(
      invoiceScopeFor({
        permissions: new Set(),
        dentistId: 'dentist-1',
        isOwner: false
      })
    ).toBe('none');
  });

  test('visitScopeFor uses visit permissions', () => {
    expect(
      visitScopeFor({
        permissions: new Set([PERMISSIONS.OTHER_VISITS_READ]),
        dentistId: null,
        isOwner: false
      })
    ).toBe('all');

    expect(
      visitScopeFor({
        permissions: new Set([PERMISSIONS.MY_VISITS_READ]),
        dentistId: 'dentist-1',
        isOwner: false
      })
    ).toBe('own');
  });

  test('shouldAffectViewerStats respects invoice scope', () => {
    expect(shouldAffectViewerStats('a', 'b', 'all')).toBe(true);
    expect(shouldAffectViewerStats('a', 'b', 'none')).toBe(false);
    expect(shouldAffectViewerStats('a', 'a', 'own')).toBe(true);
    expect(shouldAffectViewerStats('a', 'b', 'own')).toBe(false);
    expect(shouldAffectViewerStats(null, 'a', 'own')).toBe(false);
  });
});
