import { PERMISSIONS, RBAC } from './rbac';

export type DentistScopedAccess = 'all' | 'own' | 'none';

export type CashFlowPeriod = 'weekly' | 'monthly';

export type CashFlowPeriodBucket = {
  periodStart: string;
  periodEnd: string;
  label: string;
  startMs: number;
  endMs: number;
};

export type MonthBoundsMs = {
  startMs: number;
  endMs: number;
  periodStart: string;
  periodEnd: string;
};

export type OutstandingShareResult = {
  gross: number;
  share: number;
  countsTowardOutstanding: boolean;
};

export type OptionalDateRangeMs = {
  startMs: number | null;
  endMs: number | null;
};

export type ScopedAccessInput = {
  permissions: ReadonlySet<string>;
  dentistId: string | null;
  isOwner?: boolean;
};

const CASH_FLOW_PERIODS_COUNT = 12;

export function parseMoneyAmount(
  value: string | number | null | undefined
): number {
  if (value === null || value === undefined) {
    return 0;
  }

  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoneyAmount(value: number): string {
  return value.toFixed(2);
}

export function getCommissionFraction(
  commissionRate: number | null | undefined
): number {
  return (commissionRate ?? 0) / 100;
}

export function applyCommissionShare(
  amount: number,
  commissionFraction: number
): number {
  return amount * commissionFraction;
}

export function computeOutstandingGross(
  totalAmount: number,
  paidAmount: number
): number {
  return Math.max(totalAmount - paidAmount, 0);
}

export function computeOutstandingShare(
  totalAmount: number,
  paidAmount: number,
  commissionFraction: number
): OutstandingShareResult {
  const gross = computeOutstandingGross(totalAmount, paidAmount);
  const share = applyCommissionShare(gross, commissionFraction);

  return {
    gross,
    share,
    countsTowardOutstanding: share > 0 && commissionFraction > 0
  };
}

export function adjustOutstandingCount(
  previousCount: number,
  hadOutstanding: boolean,
  hasOutstanding: boolean
): number {
  if (!hadOutstanding && hasOutstanding) {
    return previousCount + 1;
  }

  if (hadOutstanding && !hasOutstanding) {
    return previousCount - 1;
  }

  return previousCount;
}

export function computeMonthBoundsMs(
  referenceTimestamp: number,
  timezoneOffsetMinutes?: number
): MonthBoundsMs {
  const offsetMinutes = timezoneOffsetMinutes ?? 0;
  const localNow = referenceTimestamp - offsetMinutes * 60 * 1000;
  const anchor = new Date(localNow);
  const y = anchor.getUTCFullYear();
  const m = anchor.getUTCMonth();
  const startUtc = Date.UTC(y, m, 1, 0, 0, 0, 0);
  const endUtc = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999)).getTime();
  const startMs = startUtc + offsetMinutes * 60 * 1000;
  const endMs = endUtc + offsetMinutes * 60 * 1000;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

  return {
    startMs,
    endMs,
    periodStart: `${y}-${String(m + 1).padStart(2, '0')}-01`,
    periodEnd: `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
  };
}

export function buildCashFlowPeriods(
  period: CashFlowPeriod,
  referenceTimestamp: number
): CashFlowPeriodBucket[] {
  const now = new Date(referenceTimestamp);
  const periods: CashFlowPeriodBucket[] = [];

  if (period === 'weekly') {
    for (let i = CASH_FLOW_PERIODS_COUNT - 1; i >= 0; i -= 1) {
      const weekStart = startOfWeek(subDays(now, i * 7));
      const weekEnd = new Date(weekStart.getTime());
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      periods.push({
        periodStart: formatDate(weekStart),
        periodEnd: formatDate(weekEnd),
        label: formatLabel(weekStart, 'short'),
        startMs: weekStart.getTime(),
        endMs: weekEnd.getTime()
      });
    }
  } else {
    for (let i = CASH_FLOW_PERIODS_COUNT - 1; i >= 0; i -= 1) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = endOfMonth(monthStart);
      periods.push({
        periodStart: formatDate(monthStart),
        periodEnd: formatDate(monthEnd),
        label: formatLabel(monthStart, 'month'),
        startMs: monthStart.getTime(),
        endMs: monthEnd.getTime()
      });
    }
  }

  return periods;
}

export function pickCashFlowBucket<T extends CashFlowPeriodBucket>(
  periods: T[],
  timestampMs: number
): T | null {
  for (const bucket of periods) {
    if (timestampMs >= bucket.startMs && timestampMs <= bucket.endMs) {
      return bucket;
    }
  }

  return null;
}

export function isTimestampInRange(
  timestampMs: number,
  startMs: number | null,
  endMs: number | null
): boolean {
  if (startMs !== null && timestampMs < startMs) {
    return false;
  }

  if (endMs !== null && timestampMs > endMs) {
    return false;
  }

  return true;
}

export function parseOptionalDateRangeMs(
  startDate?: string,
  endDate?: string
): OptionalDateRangeMs {
  const startMs =
    startDate && startDate.trim().length > 0 ? Date.parse(startDate) : null;
  const endMs =
    endDate && endDate.trim().length > 0 ? Date.parse(endDate) : null;

  return {
    startMs: startMs !== null && Number.isFinite(startMs) ? startMs : null,
    endMs: endMs !== null && Number.isFinite(endMs) ? endMs : null
  };
}

function scopedAccessFor(
  memberCtx: ScopedAccessInput,
  ownReadPermission: string,
  otherReadPermission: string
): DentistScopedAccess {
  if (
    memberCtx.isOwner === true ||
    memberCtx.permissions.has(RBAC.OWNER_WILDCARD) ||
    memberCtx.permissions.has(otherReadPermission)
  ) {
    return 'all';
  }

  if (memberCtx.dentistId && memberCtx.permissions.has(ownReadPermission)) {
    return 'own';
  }

  return 'none';
}

export function invoiceScopeFor(memberCtx: ScopedAccessInput): DentistScopedAccess {
  return scopedAccessFor(
    memberCtx,
    PERMISSIONS.MY_INVOICES_READ,
    PERMISSIONS.OTHER_INVOICES_READ
  );
}

export function visitScopeFor(memberCtx: ScopedAccessInput): DentistScopedAccess {
  return scopedAccessFor(
    memberCtx,
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ
  );
}

export function shouldAffectViewerStats(
  viewerDentistId: string | null,
  resourceDentistId: string | null,
  invoiceScope: DentistScopedAccess
): boolean {
  if (invoiceScope === 'none') {
    return false;
  }

  if (invoiceScope === 'all') {
    return true;
  }

  return (
    viewerDentistId !== null &&
    resourceDentistId !== null &&
    viewerDentistId === resourceDentistId
  );
}

function startOfWeek(date: Date): Date {
  const result = new Date(date.getTime());
  const day = result.getDay();
  result.setDate(result.getDate() - day);
  result.setHours(0, 0, 0, 0);
  return result;
}

function startOfMonth(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), 1);
  result.setHours(0, 0, 0, 0);
  return result;
}

function endOfMonth(date: Date): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  result.setHours(23, 59, 59, 999);
  return result;
}

function subDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() - days);
  return result;
}

function subMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setMonth(result.getMonth() - months);
  return result;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLabel(date: Date, kind: 'short' | 'month'): string {
  const month = date.toLocaleString('en-US', { month: 'short' });
  if (kind === 'short') {
    return `${month} ${date.getDate()}`;
  }
  return `${month} ${date.getFullYear()}`;
}
