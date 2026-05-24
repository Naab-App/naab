const MS_PER_MINUTE = 60_000;

function getLocalCalendarDayNoonUtcMs(
  nowMs: number,
  timezoneOffsetMinutes: number
): number {
  const localNowMs = nowMs - timezoneOffsetMinutes * MS_PER_MINUTE;
  const localDate = new Date(localNowMs);

  return (
    Date.UTC(
      localDate.getUTCFullYear(),
      localDate.getUTCMonth(),
      localDate.getUTCDate(),
      12,
      0,
      0,
      0
    ) +
    timezoneOffsetMinutes * MS_PER_MINUTE
  );
}

export function getDashboardTodayVisitsQueryParams(
  nowMs: number,
  timezoneOffsetMinutes: number
): {
  referenceTimestamp: number;
  timezoneOffsetMinutes: number;
} {
  return {
    referenceTimestamp: getLocalCalendarDayNoonUtcMs(
      nowMs,
      timezoneOffsetMinutes
    ),
    timezoneOffsetMinutes
  };
}
