export type CashFlowPeriod = "weekly" | "monthly";

export type CashFlowPeriodBucket = {
  periodStart: string;
  periodEnd: string;
  label: string;
  startMs: number;
  endMs: number;
};

const PERIODS_COUNT = 12;

export function computeMonthBoundsMs(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number | undefined,
): { startMs: number; endMs: number; periodStart: string; periodEnd: string } {
  const offsetMinutes = timezoneOffsetMinutes ?? 0;
  const localNow = referenceTimestamp - offsetMinutes * 60 * 1000;
  const anchor = new Date(localNow);
  const y = anchor.getUTCFullYear();
  const m = anchor.getUTCMonth();
  const startMs =
    Date.UTC(y, m, 1, 0, 0, 0, 0) + offsetMinutes * 60 * 1000;
  const endMs =
    new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999)).getTime() +
    offsetMinutes * 60 * 1000;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const month = String(m + 1).padStart(2, "0");
  return {
    startMs,
    endMs,
    periodStart: `${y}-${month}-01`,
    periodEnd: `${y}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function computeDayBoundsMs(
  referenceTimestamp: number,
  timezoneOffsetMinutes: number | undefined,
): { startMs: number; endMs: number } {
  const offsetMinutes = timezoneOffsetMinutes ?? 0;
  const local = new Date(referenceTimestamp - offsetMinutes * 60 * 1000);
  local.setUTCHours(0, 0, 0, 0);
  const startMs = local.getTime() + offsetMinutes * 60 * 1000;
  return { startMs, endMs: startMs + 24 * 60 * 60 * 1000 };
}

export function buildCashFlowPeriods(
  period: CashFlowPeriod,
  referenceTimestamp: number,
): CashFlowPeriodBucket[] {
  const now = new Date(referenceTimestamp);
  const periods: CashFlowPeriodBucket[] = [];
  const push = (start: Date, end: Date, labelKind: "short" | "month") => {
    periods.push({
      periodStart: formatDate(start),
      periodEnd: formatDate(end),
      label: formatLabel(start, labelKind),
      startMs: start.getTime(),
      endMs: end.getTime(),
    });
  };

  if (period === "weekly") {
    for (let i = PERIODS_COUNT - 1; i >= 0; i -= 1) {
      const weekStart = startOfWeek(shiftDate(now, "day", -i * 7));
      push(weekStart, endOfDay(shiftDate(weekStart, "day", 6)), "short");
    }
    return periods;
  }

  for (let i = PERIODS_COUNT - 1; i >= 0; i -= 1) {
    const monthStart = startOfMonth(shiftDate(now, "month", -i));
    push(monthStart, endOfMonth(monthStart), "month");
  }
  return periods;
}

export function pickBucket<
  T extends { startMs: number; endMs: number; periodStart: string },
>(periods: T[], timestamp: number): T | null {
  for (const bucket of periods) {
    if (timestamp >= bucket.startMs && timestamp <= bucket.endMs) {
      return bucket;
    }
  }
  return null;
}

function shiftDate(
  date: Date,
  unit: "day" | "month",
  delta: number,
): Date {
  const result = new Date(date.getTime());
  if (unit === "day") result.setDate(result.getDate() + delta);
  else result.setMonth(result.getMonth() + delta);
  return result;
}

function startOfWeek(date: Date): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() - result.getDay());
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

function endOfDay(date: Date): Date {
  const result = new Date(date.getTime());
  result.setHours(23, 59, 59, 999);
  return result;
}

function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatLabel(date: Date, kind: "short" | "month"): string {
  const month = date.toLocaleString("en-US", { month: "short" });
  return kind === "short"
    ? `${month} ${date.getDate()}`
    : `${month} ${date.getFullYear()}`;
}
