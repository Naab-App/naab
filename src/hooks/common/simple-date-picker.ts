import * as React from 'react';

interface UseSimpleDatePickerProps {
  value: Date | null;
  onChange: (date: Date | null) => void;
}

export type UseSimpleDatePickerHook = ReturnType<typeof useSimpleDatePicker>;

export function useSimpleDatePicker(props: UseSimpleDatePickerProps) {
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

  const handleDayClick = React.useCallback(
    (date: Date) => {
      props.onChange(date);
      setIsOpen(false);
    },
    [props.onChange]
  );

  const handleClear = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      props.onChange(null);
    },
    [props.onChange]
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
