import { type SyntheticEvent, useCallback, useEffect, useState } from 'react';

interface SimpleDatePickerPropsHook {
  value: Date | null;
  onChange: (date: Date | null) => void;
}

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export type UseSimpleDatePickerHook = ReturnType<typeof useSimpleDatePicker>;

export function useSimpleDatePicker(props: SimpleDatePickerPropsHook) {
  const { value, onChange } = props;

  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(() => monthStart(value ?? new Date()));

  useEffect(() => {
    if (isOpen && value) setMonth(monthStart(value));
  }, [isOpen, value]);

  const handleDayClick = useCallback(
    (date: Date) => {
      onChange(date);
      setIsOpen(false);
    },
    [onChange]
  );

  const handleClear = useCallback(
    (e: SyntheticEvent) => {
      e.stopPropagation();
      onChange(null);
    },
    [onChange]
  );

  const openPicker = useCallback(() => setIsOpen(true), []);

  return {
    isOpen,
    setIsOpen,
    month,
    setMonth,
    handleDayClick,
    handleClear,
    openPicker
  };
}
