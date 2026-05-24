import { useCallback, useMemo } from 'react';
import { TextAaIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppearancePickerOption } from '@/@types/pages/_app/settings/tab-appearance/appearance-option-picker';
import { FONT_SIZE_OPTIONS } from '@/constants/pages/_app/settings';
import type { FontSize } from '@/stores/user-preferences';

const FONT_SIZE_ICON_SIZES: Record<FontSize, string> = {
  small: 'size-3.5',
  medium: 'size-4',
  large: 'size-5'
};

export interface FontSizeSectionPropsHook {
  value: FontSize;
  onChange: (size: FontSize) => void;
}

export function useFontSizeSection(props: FontSizeSectionPropsHook) {
  const { t } = useTranslation();

  const handleValueChange = useCallback(
    (value: string) => {
      props.onChange(value as FontSize);
    },
    [props.onChange]
  );

  const options: AppearancePickerOption[] = useMemo(
    () =>
      FONT_SIZE_OPTIONS.map((option) => ({
        value: option.value,
        label: t(option.labelKey),
        icon: <TextAaIcon className={FONT_SIZE_ICON_SIZES[option.value]} />
      })),
    [t]
  );

  return {
    t,
    handleValueChange,
    options
  };
}
