const CALENDAR_CELL_COUNT = 42;

function range(length: number, start = 1): number[] {
  return Array.from({ length }, (_, index) => start + index);
}

export function getMonthGridDays(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const previousMonthDays = new Date(year, monthIndex, 0).getDate();
  const prevMonthTrailingDays = range(
    firstDay,
    previousMonthDays - firstDay + 1
  );
  const currentMonthDays = range(daysInMonth);
  const nextMonthLeadingDays = range(
    CALENDAR_CELL_COUNT - firstDay - daysInMonth
  );

  return {
    daysInMonth,
    firstDay,
    prevMonthTrailingDays,
    currentMonthDays,
    nextMonthLeadingDays
  };
}
