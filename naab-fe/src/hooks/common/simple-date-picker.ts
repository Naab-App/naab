import { useCallback, useEffect, useState } from 'react';

interface SimpleDatePickerPropsHook {
  value: Date | null;
  onChange: (date: Date | null) => void;
}

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export type UseSimpleDatePickerHook = ReturnType<typeof useSimpleDatePicker>;

export function useSimpleDatePicker(props: SimpleDatePickerPropsHook) {
  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(() => monthStart(props.value ?? new Date()));

  useEffect(() => {
    if (isOpen && props.value) {
      setMonth(monthStart(props.value));
    }
  }, [isOpen, props.value]);

  const handleDayClick = useCallback(
    (date: Date) => {
      props.onChange(date);
      setIsOpen(false);
    },
    [props.onChange]
  );

  return {
    isOpen,
    setIsOpen,
    month,
    setMonth,
    handleDayClick
  };
}
