const MONTH_GRID_CELL_COUNT = 42;

export interface MonthGridDays {
  daysInMonth: number;
  prevMonthTrailingDays: number[];
  currentMonthDays: number[];
  nextMonthLeadingDays: number[];
}

function dayNumbers(length: number, start = 1): number[] {
  return Array.from({ length }, (_, index) => start + index);
}

export function getMonthGridDays(month: Date): MonthGridDays {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const weekdayOfFirst = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPreviousMonth = new Date(year, monthIndex, 0).getDate();
  const leadingDayCount = weekdayOfFirst;
  const trailingDayCount =
    MONTH_GRID_CELL_COUNT - weekdayOfFirst - daysInMonth;

  return {
    daysInMonth,
    prevMonthTrailingDays: dayNumbers(
      leadingDayCount,
      daysInPreviousMonth - leadingDayCount + 1
    ),
    currentMonthDays: dayNumbers(daysInMonth),
    nextMonthLeadingDays: dayNumbers(trailingDayCount)
  };
}
