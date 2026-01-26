import * as React from 'react';

import {
  formatDateInput,
  parseFlexibleDate
} from '@/schemas/common/date-time-picker';

interface UseDatePickerOptions {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  locale?: string;
}

export function useDatePicker(options: UseDatePickerOptions) {
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(
    options.value ?? null
  );
  const [currentMonth, setCurrentMonth] = React.useState(
    options.value ?? new Date()
  );
  const [dateInput, setDateInput] = React.useState('');
  const [dateInputError, setDateInputError] = React.useState(false);

  React.useEffect(() => {
    if (selectedDate) {
      setDateInput(formatDateInput(selectedDate));
    } else {
      setDateInput('');
    }
  }, [selectedDate]);

  React.useEffect(() => {
    if (options.value !== undefined) {
      setSelectedDate(options.value);
      if (options.value) {
        setCurrentMonth(new Date(options.value));
      }
    }
  }, [options.value]);

  const handleDateSelect = React.useCallback(
    (day: number) => {
      const newDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        day
      );
      setSelectedDate(newDate);
      options.onChange?.(newDate);
    },
    [currentMonth, options]
  );

  const handleDateSelectWithOffset = React.useCallback(
    (day: number, monthOffset: number) => {
      const targetMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + monthOffset,
        day
      );
      setSelectedDate(targetMonth);
      setCurrentMonth(
        new Date(targetMonth.getFullYear(), targetMonth.getMonth())
      );
      options.onChange?.(targetMonth);
    },
    [currentMonth, options]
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

  const handleFlexibleDateInput = React.useCallback(
    (input: string): boolean => {
      if (!input.trim()) {
        setSelectedDate(null);
        setDateInputError(false);
        options.onChange?.(null);
        return true;
      }
      const parsed = parseFlexibleDate(input, currentMonth);
      if (parsed) {
        setSelectedDate(parsed);
        setCurrentMonth(new Date(parsed.getFullYear(), parsed.getMonth()));
        setDateInputError(false);
        options.onChange?.(parsed);
        return true;
      }
      setDateInputError(true);
      return false;
    },
    [currentMonth, options]
  );

  const clearDate = React.useCallback(() => {
    setSelectedDate(null);
    setDateInput('');
    options.onChange?.(null);
  }, [options]);

  const monthName = currentMonth.toLocaleString(options.locale ?? 'en-US', {
    month: 'long',
    year: 'numeric'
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

  return {
    selectedDate,
    currentMonth,
    dateInput,
    dateInputError,
    monthName,
    daysInMonth,
    firstDay,
    prevMonthTrailingDays,
    nextMonthLeadingDays,
    handleDateSelect,
    handleDateSelectWithOffset,
    prevMonth,
    nextMonth,
    isSelectedDay,
    isToday,
    handleFlexibleDateInput,
    clearDate
  };
}

export type UseDatePickerReturn = ReturnType<typeof useDatePicker>;
