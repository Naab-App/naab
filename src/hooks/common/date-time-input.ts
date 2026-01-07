import * as React from 'react';

interface UseDateTimeInputOptions {
  selectedDate: Date;
  hours: number;
  minutes: number;
  currentMonth: Date;
  onDateChange: (date: Date) => void;
  onTimeChange: (hours: number, minutes: number) => void;
  onMonthChange: (month: Date) => void;
}

export function useDateTimeInput(options: UseDateTimeInputOptions) {
  const handleDateShortcut = React.useCallback(
    (day: number) => {
      const targetMonth = options.currentMonth;
      const daysInMonth = new Date(
        targetMonth.getFullYear(),
        targetMonth.getMonth() + 1,
        0
      ).getDate();
      const validDay = Math.min(day, daysInMonth);
      const newDate = new Date(
        targetMonth.getFullYear(),
        targetMonth.getMonth(),
        validDay
      );
      options.onDateChange(newDate);
    },
    [options]
  );

  const handleTimeShortcut = React.useCallback(
    (hour: number) => {
      const pmHour = hour === 12 ? 12 : hour + 12;
      options.onTimeChange(pmHour, 0);
    },
    [options]
  );

  return {
    handleDateShortcut,
    handleTimeShortcut
  };
}

export type UseDateTimeInputReturn = ReturnType<typeof useDateTimeInput>;
