import { useState } from 'react';

interface SimpleDatePickerPropsHook {
  value: Date | null;
  onChange: (date: Date | null) => void;
}

function monthStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export type UseSimpleDatePickerHook = ReturnType<typeof useSimpleDatePicker>;

export function useSimpleDatePicker(props: SimpleDatePickerPropsHook) {
  const [isOpen, setIsOpenState] = useState(false);
  const [month, setMonth] = useState(() =>
    monthStart(props.value ?? new Date())
  );

  return {
    isOpen,
    setIsOpen: (open: boolean) => {
      setIsOpenState(open);
      if (open && props.value) {
        setMonth(monthStart(props.value));
      }
    },
    month,
    setMonth,
    handleDayClick: (date: Date) => {
      props.onChange(date);
      setIsOpenState(false);
    }
  };
}
