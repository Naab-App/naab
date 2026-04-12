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

interface UseDateTimePickerOptions {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  duration?: number;
  defaultDuration?: number;
  locale?: string;
  mode?: DateTimePickerMode;
  open?: boolean;
}

export function useDateTimePicker(options: UseDateTimePickerOptions) {
  const mode = options.mode ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';

  const [selectedDate, setSelectedDate] = React.useState<Date | null>(
    options.value ?? (includesDate ? new Date() : null)
  );
  const [selectedDuration, setSelectedDuration] = React.useState<
    number | undefined
  >(options.duration ?? options.defaultDuration);
  const [currentMonth, setCurrentMonth] = React.useState(
    options.value ?? new Date()
  );
  const [hours, setHours] = React.useState(
    (options.value ?? new Date()).getHours()
  );
  const [minutes, setMinutes] = React.useState(
    (options.value ?? new Date()).getMinutes()
  );
  const [selectionMode, setSelectionMode] = React.useState<'hour' | 'minute'>(
    'hour'
  );
  const [dateInput, setDateInput] = React.useState('');
  const [timeInput, setTimeInput] = React.useState('');
  const [dateInputError, setDateInputError] = React.useState(false);
  const [timeInputError, setTimeInputError] = React.useState(false);

  const clockRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (selectedDate) {
      setDateInput(formatDateInput(selectedDate));
    } else {
      setDateInput('');
    }
  }, [selectedDate]);

  React.useEffect(() => {
    setTimeInput(formatTimeInput(hours, minutes, options.locale));
  }, [hours, minutes, options.locale]);

  React.useEffect(() => {
    if (options.value) {
      setSelectedDate(options.value);
      setCurrentMonth(new Date(options.value));
      setHours(options.value.getHours());
      setMinutes(options.value.getMinutes());
    } else if (options.value === null) {
      setSelectedDate(null);
    }
  }, [options.value]);

  React.useEffect(() => {
    if (options.open) {
      if (options.value) {
        setSelectedDate(options.value);
        setCurrentMonth(new Date(options.value));
        setHours(options.value.getHours());
        setMinutes(options.value.getMinutes());
      } else {
        const now = new Date();
        if (includesDate) {
          if (mode === 'date') {
            setSelectedDate(null);
            setCurrentMonth(now);
          } else {
            setSelectedDate(now);
            setCurrentMonth(now);
          }
        }
        setHours(now.getHours());
        setMinutes(now.getMinutes());
      }
      setSelectedDuration(options.duration ?? options.defaultDuration);
      setDateInputError(false);
      setTimeInputError(false);
    }
  }, [options.open, mode, includesDate]);

  React.useEffect(() => {
    setSelectedDuration(options.duration ?? options.defaultDuration);
  }, [options.duration, options.defaultDuration]);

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
      const newDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        day
      );
      setSelectedDate(newDate);
    },
    [currentMonth]
  );

  const handleCalendarSelect = React.useCallback((date: Date | undefined) => {
    if (!date) return;
    setSelectedDate(date);
    setCurrentMonth(new Date(date));
  }, []);

  const setTimeFromAngle = React.useCallback(
    (angle: number, clockMode: 'hour' | 'minute') => {
      if (clockMode === 'hour') {
        let hour = Math.round(angle / 30) % 12;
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
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );
  }, [currentMonth]);

  const nextMonth = React.useCallback(() => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)
    );
  }, [currentMonth]);

  const getDaysInMonth = React.useCallback((date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }, []);

  const getFirstDayOfMonth = React.useCallback((date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  }, []);

  const isSelectedDay = React.useCallback(
    (day: number, monthOffset = 0) => {
      if (!selectedDate) return false;
      const targetMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + monthOffset
      );

      return (
        selectedDate.getDate() === day &&
        selectedDate.getMonth() === targetMonth.getMonth() &&
        selectedDate.getFullYear() === targetMonth.getFullYear()
      );
    },
    [selectedDate, currentMonth]
  );

  const isToday = React.useCallback(
    (day: number, monthOffset = 0) => {
      const today = new Date();
      const targetMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + monthOffset
      );

      return (
        today.getDate() === day &&
        today.getMonth() === targetMonth.getMonth() &&
        today.getFullYear() === targetMonth.getFullYear()
      );
    },
    [currentMonth]
  );

  const handleDateSelectWithOffset = React.useCallback(
    (day: number, monthOffset: number) => {
      const targetMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + monthOffset,
        day
      );
      setSelectedDate(targetMonth);
      if (monthOffset !== 0) {
        setCurrentMonth(
          new Date(targetMonth.getFullYear(), targetMonth.getMonth())
        );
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
      setSelectedDate(parsed);
      setCurrentMonth(new Date(parsed));
    } else {
      setDateInputError(true);
    }
  }, []);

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
      setTimeInput(formatTimeInput(hours, minutes, options.locale));
      setTimeInputError(false);
    }
  }, [timeInputError, hours, minutes, options.locale]);

  const handleDateShortcut = React.useCallback(
    (day: number) => {
      const daysInCurrentMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        0
      ).getDate();
      const validDay = Math.min(day, daysInCurrentMonth);
      const newDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        validDay
      );
      setSelectedDate(newDate);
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
        setSelectedDate(parsed);
        setCurrentMonth(new Date(parsed.getFullYear(), parsed.getMonth()));
        setDateInputError(false);

        return { ok: true, changed };
      }
      setDateInputError(true);

      return { ok: false };
    },
    [currentMonth, selectedDate]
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

    return Math.floor(selectedDuration / 60);
  }, [selectedDuration]);

  const durationMinutes = React.useMemo(() => {
    if (selectedDuration === undefined) return 0;

    return selectedDuration % 60;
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

  const hourAngle = ((hours % 12) / 12) * 360;
  const minuteAngle = (minutes / 60) * 360;

  const pickerLocale = options.locale ?? 'en-US';
  const monthName = currentMonth.toLocaleString(pickerLocale, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(pickerLocale)
  });
  const daysInMonth = getDaysInMonth(currentMonth);
  const firstDay = getFirstDayOfMonth(currentMonth);

  const prevMonthDate = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() - 1
  );
  const prevMonthDays = getDaysInMonth(prevMonthDate);
  const prevMonthTrailingDays = Array.from({ length: firstDay }).map(
    (_, i) => prevMonthDays - firstDay + 1 + i
  );

  const totalCells = firstDay + daysInMonth;
  const minCells = 42;
  const cellsToFillRow = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  const remainingCells = Math.max(cellsToFillRow, minCells - totalCells);
  const nextMonthLeadingDays = Array.from({ length: remainingCells }).map(
    (_, i) => i + 1
  );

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

export type UseDateTimePickerReturn = ReturnType<typeof useDateTimePicker>;
