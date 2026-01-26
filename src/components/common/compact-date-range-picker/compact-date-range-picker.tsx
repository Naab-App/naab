import * as React from 'react';

import type { DateRange } from '@/@types/common/data-table-filters';
import {
  CalendarIcon,
  CaretLeftIcon,
  CaretRightIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn, formatDate } from '@/utils/common';

interface CompactDateRangePickerProps {
  label?: string;
  value: DateRange;
  onChange: (range: DateRange) => void;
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

function getCalendarDays(month: Date) {
  const year = month.getFullYear();
  const m = month.getMonth();
  const firstDayOfMonth = new Date(year, m, 1);
  const lastDayOfMonth = new Date(year, m + 1, 0);
  const startDayOfWeek = firstDayOfMonth.getDay();
  const totalDaysInMonth = lastDayOfMonth.getDate();
  const prevMonth = new Date(year, m, 0);
  const prevMonthTotalDays = prevMonth.getDate();
  const prevMonthTrailingDays: number[] = [];
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    prevMonthTrailingDays.push(prevMonthTotalDays - i);
  }
  const currentMonthDays = Array.from(
    { length: totalDaysInMonth },
    (_, i) => i + 1
  );
  const totalCells = 42;
  const remainingCells =
    totalCells - prevMonthTrailingDays.length - currentMonthDays.length;
  const nextMonthLeadingDays = Array.from(
    { length: remainingCells },
    (_, i) => i + 1
  );
  return { prevMonthTrailingDays, currentMonthDays, nextMonthLeadingDays };
}

interface CalendarMonthProps {
  month: Date;
  tempFrom: Date | null;
  tempTo: Date | null;
  onDayClick: (day: number, month: Date) => void;
}

function CalendarMonth(props: CalendarMonthProps) {
  const { t, i18n } = useTranslation();
  const { month, tempFrom, tempTo, onDayClick } = props;
  const calendarDays = React.useMemo(() => getCalendarDays(month), [month]);
  const monthName = month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric'
  });
  const getDateForDay = (day: number, monthOffset: number = 0) => {
    return new Date(month.getFullYear(), month.getMonth() + monthOffset, day);
  };
  const isFromDate = (day: number, monthOffset: number = 0) => {
    if (!tempFrom) return false;
    const date = getDateForDay(day, monthOffset);
    return date.toDateString() === tempFrom.toDateString();
  };
  const isToDate = (day: number, monthOffset: number = 0) => {
    if (!tempTo) return false;
    const date = getDateForDay(day, monthOffset);
    return date.toDateString() === tempTo.toDateString();
  };
  const isInRange = (day: number, monthOffset: number = 0) => {
    if (!tempFrom || !tempTo) return false;
    const date = getDateForDay(day, monthOffset);
    return date > tempFrom && date < tempTo;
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
            onClick={() => onDayClick(day, getDateForDay(day, -1))}
            className={getDayClasses(day, -1, true)}
          >
            {day}
          </button>
        ))}
        {calendarDays.currentMonthDays.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => onDayClick(day, getDateForDay(day, 0))}
            className={getDayClasses(day, 0, false)}
          >
            {day}
          </button>
        ))}
        {calendarDays.nextMonthLeadingDays.map((day) => (
          <button
            key={`next-${day}`}
            type="button"
            onClick={() => onDayClick(day, getDateForDay(day, 1))}
            className={getDayClasses(day, 1, true)}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CompactDateRangePicker(props: CompactDateRangePickerProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [leftMonth, setLeftMonth] = React.useState(() => new Date());
  const [selectingTo, setSelectingTo] = React.useState(false);
  const [tempFrom, setTempFrom] = React.useState<Date | null>(
    props.value.from ?? null
  );
  const [tempTo, setTempTo] = React.useState<Date | null>(
    props.value.to ?? null
  );
  const rightMonth = React.useMemo(() => {
    return new Date(leftMonth.getFullYear(), leftMonth.getMonth() + 1, 1);
  }, [leftMonth]);
  React.useEffect(() => {
    if (isOpen) {
      setTempFrom(props.value.from ?? null);
      setTempTo(props.value.to ?? null);
      setSelectingTo(Boolean(props.value.from && !props.value.to));
      if (props.value.from) {
        setLeftMonth(
          new Date(
            props.value.from.getFullYear(),
            props.value.from.getMonth(),
            1
          )
        );
      } else {
        setLeftMonth(
          new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        );
      }
    }
  }, [isOpen, props.value.from, props.value.to]);
  const goToPrevMonth = () => {
    setLeftMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };
  const goToNextMonth = () => {
    setLeftMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };
  const handleDayClick = (_day: number, clickedDate: Date) => {
    if (!selectingTo || !tempFrom) {
      setTempFrom(clickedDate);
      setTempTo(null);
      setSelectingTo(true);
    } else {
      const from = clickedDate < tempFrom ? clickedDate : tempFrom;
      const to = clickedDate < tempFrom ? tempFrom : clickedDate;
      setTempFrom(from);
      setTempTo(to);
      setSelectingTo(false);
      props.onChange({ from, to });
      setIsOpen(false);
    }
  };
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTempFrom(null);
    setTempTo(null);
    setSelectingTo(false);
    props.onChange({ from: null, to: null });
  };
  const hasValue = props.value.from || props.value.to;
  const displayText = React.useMemo(() => {
    if (props.value.from && props.value.to) {
      return `${formatDate(i18n.language, props.value.from)} - ${formatDate(i18n.language, props.value.to)}`;
    }
    if (props.value.from) {
      return formatDate(i18n.language, props.value.from);
    }
    return props.label || t('common.filters.dateRange.selectRange');
  }, [props.value, props.label, i18n.language, t]);
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'h-9 gap-2 px-3 font-normal',
            hasValue ? 'text-text-primary' : 'text-text-tertiary'
          )}
        >
          <CalendarIcon className="size-4" />
          <span className="text-sm">{displayText}</span>
          {hasValue && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleClear}
              onKeyDown={(e) => e.key === 'Enter' && handleClear(e as never)}
              className="ms-1 rounded-full hover:bg-background-elevated p-0.5"
            >
              <XIcon className="size-3" weight="bold" />
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[calc(100vw-2rem)] sm:w-auto p-0"
        align="start"
        sideOffset={4}
      >
        <div className="p-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="equal"
              className="size-7"
              onClick={goToPrevMonth}
            >
              <CaretLeftIcon className="size-4 rtl:rotate-180" />
            </Button>
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              <CalendarMonth
                month={leftMonth}
                tempFrom={tempFrom}
                tempTo={tempTo}
                onDayClick={handleDayClick}
              />
              <div className="hidden sm:block w-px bg-border-default" />
              <div className="sm:hidden h-px bg-border-default" />
              <CalendarMonth
                month={rightMonth}
                tempFrom={tempFrom}
                tempTo={tempTo}
                onDayClick={handleDayClick}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="equal"
              className="size-7"
              onClick={goToNextMonth}
            >
              <CaretRightIcon className="size-4 rtl:rotate-180" />
            </Button>
          </div>
          {selectingTo && tempFrom && (
            <div className="mt-2 text-xs text-text-secondary text-center">
              {t('common.filters.dateRange.selectEndDate')}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
