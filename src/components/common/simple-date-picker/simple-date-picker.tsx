import * as React from 'react';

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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useBreakpoint } from '@/hooks/common';
import { cn, formatDate } from '@/utils/common';

interface SimpleDatePickerProps {
  label?: string;
  value: Date | null;
  onChange: (date: Date | null) => void;
}

const WEEK_DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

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

interface CalendarGridProps {
  month: Date;
  selectedDate: Date | null;
  onDayClick: (date: Date) => void;
}

function CalendarGrid(props: CalendarGridProps) {
  const { t } = useTranslation();
  const { month, selectedDate, onDayClick } = props;
  const calendarDays = React.useMemo(() => getCalendarDays(month), [month]);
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
      'size-10 flex items-center justify-center text-sm cursor-pointer transition-colors rounded-lg';
    if (selected) {
      return cn(baseClasses, 'bg-primary text-primary-foreground font-medium');
    }
    if (isOtherMonth) {
      return cn(baseClasses, 'text-text-tertiary/50 hover:bg-background-elevated');
    }
    if (today) {
      return cn(
        baseClasses,
        'text-primary font-medium ring-1 ring-primary/50 hover:bg-background-elevated'
      );
    }
    return cn(baseClasses, 'text-text-primary hover:bg-background-elevated');
  };
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-7 gap-1 mb-2">
        {WEEK_DAY_KEYS.map((dayKey) => (
          <div
            key={dayKey}
            className="size-10 flex items-center justify-center text-xs font-medium text-text-tertiary"
          >
            {t(`common.dateTimePicker.weekDays.${dayKey}`)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.prevMonthTrailingDays.map((day) => (
          <button
            key={`prev-${day}`}
            type="button"
            onClick={() => onDayClick(getDateForDay(day, -1))}
            className={getDayClasses(day, -1, true)}
          >
            {day}
          </button>
        ))}
        {calendarDays.currentMonthDays.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => onDayClick(getDateForDay(day, 0))}
            className={getDayClasses(day, 0, false)}
          >
            {day}
          </button>
        ))}
        {calendarDays.nextMonthLeadingDays.map((day) => (
          <button
            key={`next-${day}`}
            type="button"
            onClick={() => onDayClick(getDateForDay(day, 1))}
            className={getDayClasses(day, 1, true)}
          >
            {day}
          </button>
        ))}
      </div>
    </div>
  );
}

interface CalendarContentProps {
  month: Date;
  selectedDate: Date | null;
  onMonthChange: (month: Date) => void;
  onDayClick: (date: Date) => void;
}

function CalendarContent(props: CalendarContentProps) {
  const { i18n } = useTranslation();
  const { month, selectedDate, onMonthChange, onDayClick } = props;
  const monthName = month.toLocaleString(i18n.language, {
    month: 'long',
    year: 'numeric'
  });
  const goToPrevMonth = () => {
    onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1));
  };
  const goToNextMonth = () => {
    onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1));
  };
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <Button
          type="button"
          variant="ghost"
          size="equal"
          className="size-9"
          onClick={goToPrevMonth}
        >
          <CaretLeftIcon className="size-5 rtl:rotate-180" />
        </Button>
        <span className="text-base font-medium text-text-primary">
          {monthName}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="equal"
          className="size-9"
          onClick={goToNextMonth}
        >
          <CaretRightIcon className="size-5 rtl:rotate-180" />
        </Button>
      </div>
      <CalendarGrid
        month={month}
        selectedDate={selectedDate}
        onDayClick={onDayClick}
      />
    </div>
  );
}

export function SimpleDatePicker(props: SimpleDatePickerProps) {
  const { t, i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const [isOpen, setIsOpen] = React.useState(false);
  const [month, setMonth] = React.useState(() => {
    return props.value
      ? new Date(props.value.getFullYear(), props.value.getMonth(), 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  });
  React.useEffect(() => {
    if (isOpen && props.value) {
      setMonth(new Date(props.value.getFullYear(), props.value.getMonth(), 1));
    }
  }, [isOpen, props.value]);
  const handleDayClick = (date: Date) => {
    props.onChange(date);
    setIsOpen(false);
  };
  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    props.onChange(null);
  };
  const displayText = React.useMemo(() => {
    if (props.value) {
      return formatDate(i18n.language, props.value);
    }
    return props.label || t('common.filters.date.selectDate');
  }, [props.value, props.label, i18n.language, t]);
  const triggerButton = (
    <Button
      variant="outline"
      className={cn(
        'h-9 gap-2 px-3 font-normal w-full justify-start',
        props.value ? 'text-text-primary' : 'text-text-tertiary'
      )}
      onClick={() => setIsOpen(true)}
    >
      <CalendarIcon className="size-4" />
      <span className="text-sm flex-1 text-start">{displayText}</span>
      {props.value && (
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
  );
  // Mobile: use Sheet
  if (isMobile) {
    return (
      <>
        {triggerButton}
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetContent side="bottom" className="p-0 rounded-t-2xl" showCloseButton={false}>
            <SheetHeader className="px-4 py-3 border-b border-border-default">
              <SheetTitle className="text-base">
                {props.label || t('common.filters.date.selectDate')}
              </SheetTitle>
            </SheetHeader>
            <CalendarContent
              month={month}
              selectedDate={props.value}
              onMonthChange={setMonth}
              onDayClick={handleDayClick}
            />
          </SheetContent>
        </Sheet>
      </>
    );
  }
  // Desktop: use Popover
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        {triggerButton}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" sideOffset={4}>
        <CalendarContent
          month={month}
          selectedDate={props.value}
          onMonthChange={setMonth}
          onDayClick={handleDayClick}
        />
      </PopoverContent>
    </Popover>
  );
}
