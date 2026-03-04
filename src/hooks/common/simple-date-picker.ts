import * as React from 'react';

interface UseSimpleDatePickerOptions {
  value: Date | null;
  onChange: (date: Date | null) => void;
}

export type UseSimpleDatePickerHook = ReturnType<typeof useSimpleDatePicker>;

export function useSimpleDatePicker(options: UseSimpleDatePickerOptions) {
  const { value, onChange } = options;

  const [isOpen, setIsOpen] = React.useState(false);
  const [month, setMonth] = React.useState(() => {
    return value
      ? new Date(value.getFullYear(), value.getMonth(), 1)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  });

  React.useEffect(() => {
    if (isOpen && value) {
      setMonth(new Date(value.getFullYear(), value.getMonth(), 1));
    }
  }, [isOpen, value]);

  const handleDayClick = React.useCallback(
    (date: Date) => {
      onChange(date);
      setIsOpen(false);
    },
    [onChange]
  );

  const handleClear = React.useCallback(
    (e: React.SyntheticEvent) => {
      e.stopPropagation();
      onChange(null);
    },
    [onChange]
  );

  const openPicker = React.useCallback(() => {
    setIsOpen(true);
  }, []);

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
