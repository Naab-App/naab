import type { Icon } from '@phosphor-icons/react';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppearancePickerOption } from '@/@types/pages/_app/settings/tab-appearance/appearance-option-picker';

export interface BooleanAppearanceOption {
  value: string;
  Icon: Icon;
}

export interface BooleanAppearanceOptionSectionPropsHook {
  value: boolean;
  onChange: (value: boolean) => void;
  keyPrefix: string;
  trueValue: string;
  options: readonly [BooleanAppearanceOption, BooleanAppearanceOption];
}

export function useBooleanAppearanceOptionSection(
  props: BooleanAppearanceOptionSectionPropsHook
) {
  const { t } = useTranslation();

  const falseValue = useMemo(
    () =>
      props.options.find((option) => option.value !== props.trueValue)?.value ??
      props.options[0].value,
    [props.options, props.trueValue]
  );

  const handleValueChange = useCallback(
    (selectedValue: string) => {
      props.onChange(selectedValue === props.trueValue);
    },
    [props.onChange, props.trueValue]
  );

  const pickerValue = props.value ? props.trueValue : falseValue;

  const pickerOptions: AppearancePickerOption[] = useMemo(
    () =>
      props.options.map((option) => ({
        value: option.value,
        label: t(`${props.keyPrefix}.${option.value}`),
        icon: <option.Icon className="size-4" weight="duotone" />
      })),
    [props.keyPrefix, props.options, t]
  );

  return {
    title: t(`${props.keyPrefix}.title`),
    description: t(`${props.keyPrefix}.description`),
    descriptionMobile: t(`${props.keyPrefix}.descriptionMobile`),
    pickerValue,
    handleValueChange,
    pickerOptions
  };
}
