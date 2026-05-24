import { useCallback, useMemo } from 'react';
import type { AppearancePickerOption } from '@/@types/pages/_app/settings/tab-appearance/appearance-option-picker';
import { useBreakpoint } from '@/hooks/common/breakpoint';

export interface AppearanceOptionPickerPropsHook {
  value: string;
  onValueChange: (value: string) => void;
  options: AppearancePickerOption[];
}

export function useAppearanceOptionPicker(props: AppearanceOptionPickerPropsHook) {
  const { isBelow } = useBreakpoint();
  const showAsDropdown = isBelow('lg');

  const selectedOption = useMemo(
    () => props.options.find((option) => option.value === props.value),
    [props.options, props.value]
  );

  const handleTabChange = useCallback(
    (value: string | number | null) => {
      if (value) {
        props.onValueChange(String(value));
      }
    },
    [props.onValueChange]
  );

  return {
    showAsDropdown,
    selectedOption,
    handleTabChange
  };
}
