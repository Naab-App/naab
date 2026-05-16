import {
  createSearchValidator,
  optionalStringSearchParam,
  optionalUuidSearchParam
} from '@/schemas/common/search-params';

const calendarDayPattern = /^\d{4}-\d{2}-\d{2}$/;
const calendarViews = new Set(['range', 'month', 'doctor']);

function isValidCalendarDay(value: string): boolean {
  if (!calendarDayPattern.test(value)) {
    return false;
  }

  const [yearPart, monthPart, dayPart] = value.split('-');
  const year = Number(yearPart);
  const month = Number(monthPart);
  const day = Number(dayPart);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function optionalCalendarDaySearchParam(value: unknown): string | undefined {
  const parsedValue = optionalStringSearchParam(value);

  if (parsedValue === undefined || !isValidCalendarDay(parsedValue)) {
    return undefined;
  }

  return parsedValue;
}

function optionalCalendarViewSearchParam(value: unknown): string | undefined {
  const parsedValue = optionalStringSearchParam(value);

  if (parsedValue === undefined || !calendarViews.has(parsedValue)) {
    return undefined;
  }

  return parsedValue;
}

export const reservationsSearchSchema = createSearchValidator({
  dentistId: optionalUuidSearchParam,
  date: optionalCalendarDaySearchParam,
  view: optionalCalendarViewSearchParam
});
