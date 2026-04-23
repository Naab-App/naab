import * as React from 'react';
import {
  type FlexibleParseResult,
  parseFlexibleMonthDayInYear
} from '@/schemas/common/date-time-picker';
import { AGE_PICKER_YEARS_PER_PAGE } from '@/constants/common/age-picker';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

const MIN_YEAR = 1800;
export { AGE_PICKER_YEARS_PER_PAGE } from '@/constants/common/age-picker';

function clampDayInMonth(year: number, month: number, day: number): number {
  const dim = new Date(year, month + 1, 0).getDate();

  return Math.min(day, dim);
}

export function applyYearToDate(
  prev: Date | null,
  nextYear: number
): Date | null {
  if (nextYear < MIN_YEAR) return prev;

  if (!prev) {
    return new Date(nextYear, 0, 1);
  }

  const month = prev.getMonth();
  const day = prev.getDate();
  const safeDay = clampDayInMonth(nextYear, month, day);

  return new Date(nextYear, month, safeDay);
}

function pageStartContainingYear(year: number): number {
  if (year < MIN_YEAR) return MIN_YEAR;

  const offset = year - MIN_YEAR;

  return (
    MIN_YEAR +
    Math.floor(offset / AGE_PICKER_YEARS_PER_PAGE) * AGE_PICKER_YEARS_PER_PAGE
  );
}

interface UseAgePickerOptions {
  value?: Date | null;
  locale?: string;
  open?: boolean;
}

export function useAgePicker(options: UseAgePickerOptions) {
  const locale = options.locale ?? 'en-US';
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(
    options.value ?? null
  );
  const [currentMonth, setCurrentMonth] = React.useState<Date>(() => {
    const base = options.value ?? new Date();

    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [yearWindowStart, setYearWindowStart] = React.useState(() =>
    pageStartContainingYear((options.value ?? new Date()).getFullYear())
  );

  React.useEffect(() => {
    if (options.value) {
      setSelectedDate(options.value);
      setCurrentMonth(
        new Date(options.value.getFullYear(), options.value.getMonth(), 1)
      );
      setYearWindowStart(pageStartContainingYear(options.value.getFullYear()));
    } else if (options.value === null) {
      setSelectedDate(null);
    }
  }, [options.value]);

  React.useEffect(() => {
    if (!options.open) {
      return;
    }

    if (options.value) {
      setSelectedDate(options.value);
      setCurrentMonth(
        new Date(options.value.getFullYear(), options.value.getMonth(), 1)
      );
      setYearWindowStart(pageStartContainingYear(options.value.getFullYear()));
    } else {
      const now = new Date();
      setSelectedDate(null);
      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
      setYearWindowStart(pageStartContainingYear(now.getFullYear()));
    }
  }, [options.open, options.value]);

  const lockedYear = selectedDate?.getFullYear() ?? new Date().getFullYear();

  React.useEffect(() => {
    setCurrentMonth((prev) => {
      if (prev.getFullYear() === lockedYear) {
        return prev;
      }

      return new Date(lockedYear, prev.getMonth(), 1);
    });
  }, [lockedYear]);

  const getDaysInMonth = React.useCallback((date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }, []);

  const getFirstDayOfMonth = React.useCallback((date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  }, []);

  const prevMonth = React.useCallback(() => {
    const y = lockedYear;
    const m = currentMonth.getMonth();
    if (m === 0) {
      setCurrentMonth(new Date(y, 11, 1));
    } else {
      setCurrentMonth(new Date(y, m - 1, 1));
    }
  }, [currentMonth, lockedYear]);

  const nextMonth = React.useCallback(() => {
    const y = lockedYear;
    const m = currentMonth.getMonth();
    if (m === 11) {
      setCurrentMonth(new Date(y, 0, 1));
    } else {
      setCurrentMonth(new Date(y, m + 1, 1));
    }
  }, [currentMonth, lockedYear]);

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
          new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1)
        );
      }
    },
    [currentMonth]
  );

  const shiftYearWindow = React.useCallback((deltaPages: number) => {
    setYearWindowStart((start) =>
      Math.max(MIN_YEAR, start + deltaPages * AGE_PICKER_YEARS_PER_PAGE)
    );
  }, []);

  const selectYearFromGrid = React.useCallback((year: number) => {
    setSelectedDate((prev) => applyYearToDate(prev, year));
    setYearWindowStart(pageStartContainingYear(year));
  }, []);

  const handleFlexibleYearInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const trimmed = input.trim();
      if (!/^\d{4}$/.test(trimmed)) {
        return { ok: false };
      }

      const y = parseInt(trimmed, 10);
      if (y < MIN_YEAR || y > 9999) {
        return { ok: false };
      }

      const prev = selectedDate;
      const next = applyYearToDate(prev, y);
      const changed =
        !prev ||
        prev.getFullYear() !== next?.getFullYear() ||
        prev.getMonth() !== next?.getMonth() ||
        prev.getDate() !== next?.getDate();

      if (next) {
        setSelectedDate(next);
        setCurrentMonth(new Date(y, next.getMonth(), 1));
        setYearWindowStart(pageStartContainingYear(y));

        return { ok: true, changed: !!changed };
      }

      return { ok: false };
    },
    [selectedDate]
  );

  const handleFlexibleMonthDayInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseFlexibleMonthDayInYear(
        input,
        lockedYear,
        currentMonth
      );
      if (!parsed) {
        return { ok: false };
      }

      if (parsed.getFullYear() !== lockedYear) {
        return { ok: false };
      }

      const changed =
        !selectedDate || selectedDate.getTime() !== parsed.getTime();

      setSelectedDate(parsed);
      setCurrentMonth(new Date(lockedYear, parsed.getMonth(), 1));

      return { ok: true, changed: !!changed };
    },
    [lockedYear, currentMonth, selectedDate]
  );

  const monthNameLong = currentMonth.toLocaleString(locale, {
    month: 'long',
    ...withLatinNumeralsIfArabic(locale)
  });

  const monthName = currentMonth.toLocaleString(locale, {
    month: 'long',
    year: 'numeric',
    ...withLatinNumeralsIfArabic(locale)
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

  const yearDisplay = selectedDate ? String(selectedDate.getFullYear()) : '';

  const monthDayDisplay = selectedDate
    ? selectedDate.toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        ...withLatinNumeralsIfArabic(locale)
      })
    : '';

  const getFinalDate = React.useCallback((): Date | null => {
    return selectedDate;
  }, [selectedDate]);

  const yearGridYears = React.useMemo(
    () =>
      Array.from(
        { length: AGE_PICKER_YEARS_PER_PAGE },
        (_, i) => yearWindowStart + i
      ),
    [yearWindowStart]
  );

  const canShiftYearWindowBack = yearWindowStart > MIN_YEAR;

  return {
    selectedDate,
    currentMonth,
    lockedYear,
    yearWindowStart,
    yearGridYears,
    canShiftYearWindowBack,
    monthName,
    monthNameLong,
    daysInMonth,
    firstDay,
    prevMonthTrailingDays,
    nextMonthLeadingDays,
    prevMonth,
    nextMonth,
    shiftYearWindow,
    selectYearFromGrid,
    isSelectedDay,
    isToday,
    handleDateSelect,
    handleDateSelectWithOffset,
    handleFlexibleYearInput,
    handleFlexibleMonthDayInput,
    yearDisplay,
    monthDayDisplay,
    getFinalDate,
    minYear: MIN_YEAR
  };
}

export type UseAgePickerReturn = ReturnType<typeof useAgePicker>;
