import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { getMonthGridDays } from '@/utils/common/month-grid';

type DateTimePickerMode = 'date' | 'time' | 'datetime';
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

const getMonthStart = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth());
const getMonthDate = (date: Date, monthOffset = 0, day = 1) =>
  new Date(date.getFullYear(), date.getMonth() + monthOffset, day);
const getDaysInMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
const isSameCalendarDay = (a: Date | null, b: Date) =>
  !!a &&
  a.getDate() === b.getDate() &&
  a.getMonth() === b.getMonth() &&
  a.getFullYear() === b.getFullYear();

function parseDurationMinutes(trimmed: string): number | null {
  const colon = trimmed.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colon) {
    const h = parseInt(colon[1], 10);
    const m = parseInt(colon[2], 10);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return h * MINUTES_PER_HOUR + m;
  }
  const hoursOnly = trimmed.match(/^(\d{1,2})$/);
  if (hoursOnly) {
    const h = parseInt(hoursOnly[1], 10);
    if (h >= 0 && h <= 23) return h * MINUTES_PER_HOUR;
  }

  return null;
}

export function useDateTimePicker(props: DateTimePickerPropsHook) {
  const mode = props.mode ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';
  const pickerLocale = props.locale ?? 'en-US';
  const initial = props.value ?? new Date();

  const [selectedDate, setSelectedDate] = useState<Date | null>(
    props.value ?? (includesDate ? new Date() : null)
  );
  const [selectedDuration, setSelectedDuration] = useState<number | undefined>(
    props.duration ?? props.defaultDuration
  );
  const [currentMonth, setCurrentMonth] = useState(props.value ?? new Date());
  const [hours, setHours] = useState(initial.getHours());
  const [minutes, setMinutes] = useState(initial.getMinutes());
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [dateInputError, setDateInputError] = useState(false);
  const [timeInputError, setTimeInputError] = useState(false);

  const syncCalendarDate = useCallback((date: Date) => {
    setSelectedDate(date);
    setCurrentMonth(getMonthStart(date));
  }, []);

  const syncDateTimeState = useCallback(
    (date: Date) => {
      syncCalendarDate(date);
      setHours(date.getHours());
      setMinutes(date.getMinutes());
    },
    [syncCalendarDate]
  );

  useEffect(() => {
    setDateInput(selectedDate ? formatDateInput(selectedDate) : '');
  }, [selectedDate]);

  useEffect(() => {
    setTimeInput(formatTimeInput(hours, minutes, props.locale));
  }, [hours, minutes, props.locale]);

  useEffect(() => {
    if (props.value) syncDateTimeState(props.value);
    else if (props.value === null) setSelectedDate(null);
  }, [props.value, syncDateTimeState]);

  useEffect(() => {
    setSelectedDuration(props.duration ?? props.defaultDuration);
  }, [props.duration, props.defaultDuration]);

  useEffect(() => {
    if (!props.open) return;
    if (props.value) syncDateTimeState(props.value);
    else {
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

  const buildDateTime = useCallback(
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

  const monthDayMatches = useCallback(
    (day: number, monthOffset: number, reference: Date | null) =>
      isSameCalendarDay(
        reference,
        getMonthDate(currentMonth, monthOffset, day)
      ),
    [currentMonth]
  );

  const handleDateSelect = useCallback(
    (day: number) => setSelectedDate(getMonthDate(currentMonth, 0, day)),
    [currentMonth]
  );

  const handleCalendarSelect = useCallback(
    (date: Date | undefined) => {
      if (date) syncCalendarDate(date);
    },
    [syncCalendarDate]
  );

  const prevMonth = useCallback(
    () => setCurrentMonth(getMonthDate(currentMonth, -1)),
    [currentMonth]
  );

  const nextMonth = useCallback(
    () => setCurrentMonth(getMonthDate(currentMonth, 1)),
    [currentMonth]
  );

  const isSelectedDay = useCallback(
    (day: number, monthOffset = 0) =>
      monthDayMatches(day, monthOffset, selectedDate),
    [monthDayMatches, selectedDate]
  );

  const isToday = useCallback(
    (day: number, monthOffset = 0) =>
      monthDayMatches(day, monthOffset, new Date()),
    [monthDayMatches]
  );

  const handleDateSelectWithOffset = useCallback(
    (day: number, monthOffset: number) => {
      const targetMonth = getMonthDate(currentMonth, monthOffset, day);
      setSelectedDate(targetMonth);
      if (monthOffset !== 0) setCurrentMonth(getMonthStart(targetMonth));
    },
    [currentMonth]
  );

  const handleDateInputChange = useCallback(
    (value: string) => {
      setDateInput(value);
      const parsed = parseDateInput(value);
      if (parsed) {
        setDateInputError(false);
        syncCalendarDate(parsed);
      } else {
        setDateInputError(true);
      }
    },
    [syncCalendarDate]
  );

  const handleTimeInputChange = useCallback((value: string) => {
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

  const handleDateInputBlur = useCallback(() => {
    if (dateInputError && selectedDate) {
      setDateInput(formatDateInput(selectedDate));
      setDateInputError(false);
    }
  }, [dateInputError, selectedDate]);

  const handleTimeInputBlur = useCallback(() => {
    if (timeInputError) {
      setTimeInput(formatTimeInput(hours, minutes, props.locale));
      setTimeInputError(false);
    }
  }, [timeInputError, hours, minutes, props.locale]);

  const handleDateShortcut = useCallback(
    (day: number) => {
      const validDay = Math.min(day, getDaysInMonth(currentMonth));
      setSelectedDate(getMonthDate(currentMonth, 0, validDay));
    },
    [currentMonth]
  );

  const handleTimeShortcut = useCallback((hour: number) => {
    setHours(hour === 12 ? 0 : hour);
    setMinutes(0);
  }, []);

  const handleFlexibleDateInput = useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseFlexibleDate(input, currentMonth);
      if (parsed) {
        const changed =
          !selectedDate ||
          parsed.toDateString() !== selectedDate.toDateString();
        syncCalendarDate(parsed);
        setDateInputError(false);

        return { ok: true, changed };
      }
      setDateInputError(true);

      return { ok: false };
    },
    [currentMonth, selectedDate, syncCalendarDate]
  );

  const handleFlexibleTimeInput = useCallback(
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

  const handleDurationSelect = useCallback((durationMinutes: number) => {
    setSelectedDuration(durationMinutes);
  }, []);

  const { durationHours, durationMinutes } = useMemo(() => {
    if (selectedDuration === undefined) {
      return { durationHours: 0, durationMinutes: 0 };
    }

    return {
      durationHours: Math.floor(selectedDuration / MINUTES_PER_HOUR),
      durationMinutes: selectedDuration % MINUTES_PER_HOUR
    };
  }, [selectedDuration]);

  const handleDurationInput = useCallback(
    (input: string): FlexibleParseResult => {
      const next = parseDurationMinutes(input.trim());
      if (next === null) return { ok: false };
      const changed = selectedDuration !== next;
      setSelectedDuration(next);

      return { ok: true, changed };
    },
    [selectedDuration]
  );

  const monthName = currentMonth.toLocaleString(pickerLocale, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(pickerLocale)
  });
  const { daysInMonth, firstDay, prevMonthTrailingDays, nextMonthLeadingDays } =
    useMemo(() => getMonthGridDays(currentMonth), [currentMonth]);

  const clearDate = useCallback(() => {
    setSelectedDate(null);
    setDateInput('');
  }, []);

  return {
    selectedDate,
    currentMonth,
    hours,
    minutes,
    dateInput,
    timeInput,
    dateInputError,
    timeInputError,
    monthName,
    daysInMonth,
    firstDay,
    prevMonthTrailingDays,
    nextMonthLeadingDays,
    mode,
    includesDate,
    includesTime,
    handleDateSelect,
    handleDateSelectWithOffset,
    handleCalendarSelect,
    prevMonth,
    nextMonth,
    isSelectedDay,
    isToday,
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
    getFinalDateTime: buildDateTime,
    clearDate
  };
}

export type DateTimePickerResultHook = ReturnType<typeof useDateTimePicker>;
