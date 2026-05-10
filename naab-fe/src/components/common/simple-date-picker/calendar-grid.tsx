import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';
import { getMonthGridDays } from '@/utils/common/month-grid';

interface CalendarGridProps {
  month: Date;
  selectedDate: Date | null;
  onDayClick: (date: Date) => void;
}

const WEEK_DAY_KEYS = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat'
] as const;

export function CalendarGrid(props: CalendarGridProps) {
  const { t } = useTranslation();
  const month = props.month;
  const selectedDate = props.selectedDate;
  const onDayClick = props.onDayClick;
  const calendarDays = React.useMemo(() => getMonthGridDays(month), [month]);

  const getDateForDay = (day: number, monthOffset: number = 0) => {
    return new Date(month.getFullYear(), month.getMonth() + monthOffset, day);
  };

  const isSelected = (day: number, monthOffset: number = 0) => {
    if (!selectedDate) return false;
    const date = getDateForDay(day, monthOffset);

    return date.toDateString() === selectedDate.toDateString();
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
    const selected = isSelected(day, monthOffset);
    const today = isToday(day, monthOffset);
    const baseClasses =
      'aspect-square w-full flex items-center justify-center text-sm cursor-pointer rounded-md transition-colors tabular-nums select-none';

    if (selected) {
      return cn(
        baseClasses,
        'bg-primary text-primary-foreground font-semibold hover:bg-primary'
      );
    }
    if (isOtherMonth) {
      return cn(
        baseClasses,
        'text-text-tertiary/50 font-normal hover:bg-background-elevated'
      );
    }
    if (today) {
      return cn(
        baseClasses,
        'text-primary font-semibold ring-1 ring-inset ring-primary/40 hover:bg-primary/10'
      );
    }

    return cn(
      baseClasses,
      'text-text-primary font-normal hover:bg-background-elevated'
    );
  };

  const renderDayButton = (
    day: number,
    monthOffset: number,
    isOtherMonth: boolean,
    key = String(day)
  ) => (
    <button
      key={key}
      type="button"
      onClick={() => onDayClick(getDateForDay(day, monthOffset))}
      className={getDayClasses(day, monthOffset, isOtherMonth)}
    >
      {day}
    </button>
  );

  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-7">
        {WEEK_DAY_KEYS.map((dayKey) => (
          <div
            key={dayKey}
            className="flex h-7 items-center justify-center text-[11px] font-medium text-text-tertiary"
          >
            {t(`common.dateTimePicker.weekDays.${dayKey}`)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {calendarDays.prevMonthTrailingDays.map((day) =>
          renderDayButton(day, -1, true, `prev-${day}`)
        )}
        {calendarDays.currentMonthDays.map((day) =>
          renderDayButton(day, 0, false)
        )}
        {calendarDays.nextMonthLeadingDays.map((day) =>
          renderDayButton(day, 1, true, `next-${day}`)
        )}
      </div>
    </div>
  );
}
