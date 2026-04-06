import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

const WEEK_DAY_KEYS = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat'
] as const;

function getCalendarDays(month: Date) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const lastDayOfMonth = new Date(year, monthIndex + 1, 0);
  const startDayOfWeek = firstDayOfMonth.getDay();
  const totalDaysInMonth = lastDayOfMonth.getDate();
  const previousMonth = new Date(year, monthIndex, 0);
  const previousMonthTotalDays = previousMonth.getDate();
  const prevMonthTrailingDays: number[] = [];

  for (let index = startDayOfWeek - 1; index >= 0; index -= 1) {
    prevMonthTrailingDays.push(previousMonthTotalDays - index);
  }

  const currentMonthDays = Array.from(
    { length: totalDaysInMonth },
    (_, index) => index + 1
  );
  const totalCells = 42;
  const remainingCells =
    totalCells - prevMonthTrailingDays.length - currentMonthDays.length;
  const nextMonthLeadingDays = Array.from(
    { length: remainingCells },
    (_, index) => index + 1
  );

  return { prevMonthTrailingDays, currentMonthDays, nextMonthLeadingDays };
}

interface CalendarMonthProps {
  month: Date;
  tempFrom: Date | null;
  tempTo: Date | null;
  onDayClick: (day: number, clickedDate: Date) => void;
}

export function CalendarMonth(props: CalendarMonthProps) {
  const { t, i18n } = useTranslation();
  const calendarDays = React.useMemo(
    () => getCalendarDays(props.month),
    [props.month]
  );
  const monthName = props.month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(i18n.language)
  });

  const getDateForDay = (day: number, monthOffset: number = 0) => {
    return new Date(
      props.month.getFullYear(),
      props.month.getMonth() + monthOffset,
      day
    );
  };

  const isFromDate = (day: number, monthOffset: number = 0) => {
    if (!props.tempFrom) return false;
    const date = getDateForDay(day, monthOffset);

    return date.toDateString() === props.tempFrom.toDateString();
  };

  const isToDate = (day: number, monthOffset: number = 0) => {
    if (!props.tempTo) return false;
    const date = getDateForDay(day, monthOffset);

    return date.toDateString() === props.tempTo.toDateString();
  };

  const isInRange = (day: number, monthOffset: number = 0) => {
    if (!props.tempFrom || !props.tempTo) return false;
    const date = getDateForDay(day, monthOffset);

    return date > props.tempFrom && date < props.tempTo;
  };

  const isToday = (day: number, monthOffset: number = 0) => {
    const today = new Date();
    const date = getDateForDay(day, monthOffset);

    return date.toDateString() === today.toDateString();
  };

  const getDayClasses = (
    day: number,
    monthOffset: number,
    isOtherMonth: boolean
  ) => {
    const isFrom = isFromDate(day, monthOffset);
    const isTo = isToDate(day, monthOffset);
    const inRange = isInRange(day, monthOffset);
    const today = isToday(day, monthOffset);
    const baseClasses =
      'size-8 flex items-center justify-center text-xs cursor-pointer transition-colors';

    if (isFrom && isTo) {
      return cn(
        baseClasses,
        'bg-primary text-primary-foreground font-medium rounded-md'
      );
    }
    if (isFrom) {
      return cn(
        baseClasses,
        'bg-primary text-primary-foreground font-medium rounded-s-md'
      );
    }
    if (isTo) {
      return cn(
        baseClasses,
        'bg-primary text-primary-foreground font-medium rounded-e-md'
      );
    }
    if (inRange) {
      return cn(baseClasses, 'bg-primary/10 text-primary rounded-none');
    }
    if (isOtherMonth) {
      return cn(
        baseClasses,
        'text-text-tertiary/50 hover:bg-background-elevated rounded-md'
      );
    }
    if (today) {
      return cn(
        baseClasses,
        'text-primary font-medium ring-1 ring-primary/50 hover:bg-background-elevated rounded-md'
      );
    }

    return cn(
      baseClasses,
      'text-text-primary hover:bg-background-elevated rounded-md'
    );
  };

  return (
    <div className="flex flex-col">
      <div className="text-sm font-medium text-text-primary text-center mb-2">
        {monthName}
      </div>
      <div className="grid grid-cols-7 gap-0">
        {WEEK_DAY_KEYS.map((dayKey) => (
          <div
            key={dayKey}
            className="size-8 flex items-center justify-center text-xs font-medium text-text-tertiary"
          >
            {t(`common.dateTimePicker.weekDays.${dayKey}`)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0">
        {calendarDays.prevMonthTrailingDays.map((day) => (
          <button
            key={`prev-${day}`}
            type="button"
            onClick={() => props.onDayClick(day, getDateForDay(day, -1))}
            className={getDayClasses(day, -1, true)}
          >
            {day}
          </button>
        ))}
        {calendarDays.currentMonthDays.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => props.onDayClick(day, getDateForDay(day, 0))}
            className={getDayClasses(day, 0, false)}
          >
            {day}
          </button>
        ))}
        {calendarDays.nextMonthLeadingDays.map((day) => (
          <button
            key={`next-${day}`}
            type="button"
            onClick={() => props.onDayClick(day, getDateForDay(day, 1))}
            className={getDayClasses(day, 1, true)}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  );
}
