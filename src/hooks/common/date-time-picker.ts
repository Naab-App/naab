import * as React from 'react';
import {
  type FlexibleParseResult,
  formatDateInput,
  formatTimeInput,
  parseDateInput,
  parseFlexibleDate,
  parseFlexibleTime,
  parseTimeInput
} from '@/schemas/common/date-time-picker';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

type DateTimePickerMode = 'date' | 'time' | 'datetime';
const CALENDAR_CELL_COUNT = 42;
const DAYS_PER_WEEK = 7;
const HOURS_PER_HALF_DAY = 12;
const MINUTES_PER_HOUR = 60;

interface DateTimePickerPropsHook {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  duration?: number;
  defaultDuration?: number;
  locale?: string;
  mode?: DateTimePickerMode;
  open?: boolean;
}

function getMonthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth());
}

function getMonthDate(
  date: Date,
  monthOffset = 0,
  day = 1
): Date {
  return new Date(date.getFullYear(), date.getMonth() + monthOffset, day);
}

function getDaysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function getFirstDayOfMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
}

function isSameCalendarDay(a: Date | null, b: Date): boolean {
  if (!a) {
    return false;
  }

  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

function getMonthGrid(date: Date) {
  const daysInMonth = getDaysInMonth(date);
  const firstDay = getFirstDayOfMonth(date);
  const previousMonth = getMonthDate(date, -1);
  const previousMonthDays = getDaysInMonth(previousMonth);
  const prevMonthTrailingDays = Array.from({ length: firstDay }, (_, index) => {
    return previousMonthDays - firstDay + 1 + index;
  });
  const totalCells = firstDay + daysInMonth;
  const cellsToFillRow =
    totalCells % DAYS_PER_WEEK === 0
      ? 0
      : DAYS_PER_WEEK - (totalCells % DAYS_PER_WEEK);
  const remainingCells = Math.max(
    cellsToFillRow,
    CALENDAR_CELL_COUNT - totalCells
  );
  const nextMonthLeadingDays = Array.from(
    { length: remainingCells },
    (_, index) => index + 1
  );

  return {
    daysInMonth,
    firstDay,
    prevMonthTrailingDays,
    nextMonthLeadingDays
  };
}

export function useDateTimePicker(props:DateTimePickerPropsHook) {
  const mode = props.mode ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';

  const [selectedDate, setSelectedDate] = React.useState<Date | null>(
    props.value ?? (includesDate ? new Date() : null)
  );
  const [selectedDuration, setSelectedDuration] = React.useState<
    number | undefined
  >(props.duration ?? props.defaultDuration);
  const [currentMonth, setCurrentMonth] = React.useState(
    props.value ?? new Date()
  );
  const [hours, setHours] = React.useState(
    (props.value ?? new Date()).getHours()
  );
  const [minutes, setMinutes] = React.useState(
    (props.value ?? new Date()).getMinutes()
  );
  const [selectionMode, setSelectionMode] = React.useState<'hour' | 'minute'>(
    'hour'
  );
  const [dateInput, setDateInput] = React.useState('');
  const [timeInput, setTimeInput] = React.useState('');
  const [dateInputError, setDateInputError] = React.useState(false);
  const [timeInputError, setTimeInputError] = React.useState(false);

  const clockRef = React.useRef<HTMLDivElement>(null);

  const syncCalendarDate = React.useCallback((date: Date) => {
    setSelectedDate(date);
    setCurrentMonth(getMonthStart(date));
  }, []);

  const syncDateTimeState = React.useCallback((date: Date) => {
    syncCalendarDate(date);
    setHours(date.getHours());
    setMinutes(date.getMinutes());
  }, [syncCalendarDate]);

  React.useEffect(() => {
    if (selectedDate) {
      setDateInput(formatDateInput(selectedDate));
    } else {
      setDateInput('');
    }
  }, [selectedDate]);

  React.useEffect(() => {
    setTimeInput(formatTimeInput(hours, minutes, props.locale));
  }, [hours, minutes, props.locale]);

  React.useEffect(() => {
    if (props.value) {
      syncDateTimeState(props.value);
    } else if (props.value === null) {
      setSelectedDate(null);
    }
  }, [props.value, syncDateTimeState]);

  React.useEffect(() => {
    if (!props.open) {
      return;
    }

    if (props.value) {
      syncDateTimeState(props.value);
    } else {
      const now = new Date();
      if (includesDate) {
        if (mode === 'date') {
          setSelectedDate(null);
          setCurrentMonth(getMonthStart(now));
        } else {
          syncCalendarDate(now);
        }
      }
      setHours(now.getHours());
      setMinutes(now.getMinutes());
    }

    setSelectedDuration(props.duration ?? props.defaultDuration);
    setDateInputError(false);
    setTimeInputError(false);
  }, [
    props.open,
    props.value,
    props.duration,
    props.defaultDuration,
    mode,
    includesDate,
    syncCalendarDate,
    syncDateTimeState
  ]);

  React.useEffect(() => {
    setSelectedDuration(props.duration ?? props.defaultDuration);
  }, [props.duration, props.defaultDuration]);

  const buildDateTime = React.useCallback(
    (
      newDate?: Date | null,
      newHours?: number,
      newMinutes?: number
    ): Date | null => {
      const baseDate = newDate !== undefined ? newDate : selectedDate;
      if (!baseDate) return null;
      const date = new Date(baseDate);
      if (includesTime) {
        date.setHours(newHours ?? hours);
        date.setMinutes(newMinutes ?? minutes);
      }
      date.setSeconds(0);
      date.setMilliseconds(0);

      return date;
    },
    [selectedDate, hours, minutes, includesTime]
  );

  const handleDateSelect = React.useCallback(
    (day: number) => {
      setSelectedDate(getMonthDate(currentMonth, 0, day));
    },
    [currentMonth]
  );

  const handleCalendarSelect = React.useCallback((date: Date | undefined) => {
    if (!date) return;
    syncCalendarDate(date);
  }, [syncCalendarDate]);

  const setTimeFromAngle = React.useCallback(
    (angle: number, clockMode: 'hour' | 'minute') => {
      if (clockMode === 'hour') {
        let hour = Math.round(angle / 30) % HOURS_PER_HALF_DAY;
        if (hour === 0) hour = 12;
        const isPM = hours >= 12;
        const finalHour = isPM
          ? hour === 12
            ? 12
            : hour + 12
          : hour === 12
            ? 0
            : hour;
        setHours(finalHour);
      } else {
        const minute = Math.round(angle / 6) % 60;
        setMinutes(minute);
      }
    },
    [hours]
  );

  const prevMonth = React.useCallback(() => {
    setCurrentMonth(getMonthDate(currentMonth, -1));
  }, [currentMonth]);

  const nextMonth = React.useCallback(() => {
    setCurrentMonth(getMonthDate(currentMonth, 1));
  }, [currentMonth]);

  const isSelectedDay = React.useCallback(
    (day: number, monthOffset = 0) => {
      return isSameCalendarDay(
        selectedDate,
        getMonthDate(currentMonth, monthOffset, day)
      );
    },
    [selectedDate, currentMonth]
  );

  const isToday = React.useCallback(
    (day: number, monthOffset = 0) => {
      return isSameCalendarDay(
        new Date(),
        getMonthDate(currentMonth, monthOffset, day)
      );
    },
    [currentMonth]
  );

  const handleDateSelectWithOffset = React.useCallback(
    (day: number, monthOffset: number) => {
      const targetMonth = getMonthDate(currentMonth, monthOffset, day);
      setSelectedDate(targetMonth);
      if (monthOffset !== 0) {
        setCurrentMonth(getMonthStart(targetMonth));
      }
    },
    [currentMonth]
  );

  const toggleAmPm = React.useCallback(
    (toAm: boolean) => {
      const currentIsAm = hours < 12;
      if (toAm === currentIsAm) return;
      const newHours = toAm ? hours - 12 : hours + 12;
      setHours(newHours);
    },
    [hours]
  );

  const handleDateInputChange = React.useCallback((value: string) => {
    setDateInput(value);
    const parsed = parseDateInput(value);
    if (parsed) {
      setDateInputError(false);
      syncCalendarDate(parsed);
    } else {
      setDateInputError(true);
    }
  }, [syncCalendarDate]);

  const handleTimeInputChange = React.useCallback((value: string) => {
    setTimeInput(value);
    const parsed = parseTimeInput(value);
    if (parsed) {
      setTimeInputError(false);
      setHours(parsed.hours);
      setMinutes(parsed.minutes);
    } else {
      setTimeInputError(true);
    }
  }, []);

  const handleDateInputBlur = React.useCallback(() => {
    if (dateInputError && selectedDate) {
      setDateInput(formatDateInput(selectedDate));
      setDateInputError(false);
    }
  }, [dateInputError, selectedDate]);

  const handleTimeInputBlur = React.useCallback(() => {
    if (timeInputError) {
      setTimeInput(formatTimeInput(hours, minutes, props.locale));
      setTimeInputError(false);
    }
  }, [timeInputError, hours, minutes, props.locale]);

  const handleDateShortcut = React.useCallback(
    (day: number) => {
      const daysInCurrentMonth = getDaysInMonth(currentMonth);
      const validDay = Math.min(day, daysInCurrentMonth);
      setSelectedDate(getMonthDate(currentMonth, 0, validDay));
    },
    [currentMonth]
  );

  const handleTimeShortcut = React.useCallback((hour: number) => {
    setHours(hour === 12 ? 0 : hour);
    setMinutes(0);
  }, []);

  const handleFlexibleDateInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseFlexibleDate(input, currentMonth);
      if (parsed) {
        const changed =
          !selectedDate ||
          selectedDate.getFullYear() !== parsed.getFullYear() ||
          selectedDate.getMonth() !== parsed.getMonth() ||
          selectedDate.getDate() !== parsed.getDate();
        syncCalendarDate(parsed);
        setDateInputError(false);

        return { ok: true, changed };
      }
      setDateInputError(true);

      return { ok: false };
    },
    [currentMonth, selectedDate, syncCalendarDate]
  );

  const handleFlexibleTimeInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseFlexibleTime(input);
      if (parsed) {
        const changed = parsed.hours !== hours || parsed.minutes !== minutes;
        setHours(parsed.hours);
        setMinutes(parsed.minutes);
        setTimeInputError(false);

        return { ok: true, changed };
      }
      setTimeInputError(true);

      return { ok: false };
    },
    [hours, minutes]
  );

  const handleDurationSelect = React.useCallback((durationMinutes: number) => {
    setSelectedDuration(durationMinutes);
  }, []);

  const durationHours = React.useMemo(() => {
    if (selectedDuration === undefined) return 0;

    return Math.floor(selectedDuration / MINUTES_PER_HOUR);
  }, [selectedDuration]);

  const durationMinutes = React.useMemo(() => {
    if (selectedDuration === undefined) return 0;

    return selectedDuration % MINUTES_PER_HOUR;
  }, [selectedDuration]);

  const handleDurationInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const trimmed = input.trim();
      const colonMatch = trimmed.match(/^(\d{1,2}):(\d{1,2})$/);
      if (colonMatch) {
        const h = parseInt(colonMatch[1], 10);
        const m = parseInt(colonMatch[2], 10);
        if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
          const next = h * 60 + m;
          const changed = selectedDuration !== next;
          setSelectedDuration(next);

          return { ok: true, changed };
        }
      }
      const hoursOnlyMatch = trimmed.match(/^(\d{1,2})$/);
      if (hoursOnlyMatch) {
        const h = parseInt(hoursOnlyMatch[1], 10);
        if (h >= 0 && h <= 23) {
          const next = h * 60;
          const changed = selectedDuration !== next;
          setSelectedDuration(next);

          return { ok: true, changed };
        }
      }

      return { ok: false };
    },
    [selectedDuration]
  );

  const hourAngle =
    ((hours % HOURS_PER_HALF_DAY) / HOURS_PER_HALF_DAY) * 360;
  const minuteAngle = (minutes / MINUTES_PER_HOUR) * 360;

  const pickerLocale = props.locale ?? 'en-US';
  const monthName = currentMonth.toLocaleString(pickerLocale, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(pickerLocale)
  });
  const { daysInMonth, firstDay, prevMonthTrailingDays, nextMonthLeadingDays } =
    React.useMemo(() => getMonthGrid(currentMonth), [currentMonth]);

  const isAm = hours < 12;

  const getFinalDateTime = React.useCallback((): Date | null => {
    return buildDateTime();
  }, [buildDateTime]);

  const clearDate = React.useCallback(() => {
    setSelectedDate(null);
    setDateInput('');
  }, []);

  return {
    selectedDate,
    currentMonth,
    hours,
    minutes,
    selectionMode,
    setSelectionMode,
    dateInput,
    timeInput,
    dateInputError,
    timeInputError,
    clockRef,
    hourAngle,
    minuteAngle,
    monthName,
    daysInMonth,
    firstDay,
    prevMonthTrailingDays,
    nextMonthLeadingDays,
    isAm,
    mode,
    includesDate,
    includesTime,
    handleDateSelect,
    handleDateSelectWithOffset,
    handleCalendarSelect,
    setTimeFromAngle,
    prevMonth,
    nextMonth,
    isSelectedDay,
    isToday,
    toggleAmPm,
    handleDateInputChange,
    handleTimeInputChange,
    handleDateInputBlur,
    handleTimeInputBlur,
    handleDateShortcut,
    handleTimeShortcut,
    handleFlexibleDateInput,
    handleFlexibleTimeInput,
    handleDurationSelect,
    handleDurationInput,
    durationHours,
    durationMinutes,
    selectedDuration,
    getFinalDateTime,
    clearDate
  };
}

export type DateTimePickerResultHook = ReturnType<typeof useDateTimePicker>;
