import type { Icon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';

interface BooleanAppearanceOption {
  value: string;
  Icon: Icon;
}

interface BooleanAppearanceSectionProps {
  value: boolean;
  onChange: (value: boolean) => void;
}

interface BooleanAppearanceOptionSectionProps extends BooleanAppearanceSectionProps {
  keyPrefix: string;
  trueValue: string;
  options: readonly [BooleanAppearanceOption, BooleanAppearanceOption];
}

export function BooleanAppearanceOptionSection(
  props: BooleanAppearanceOptionSectionProps
) {
  const { value, onChange, keyPrefix, trueValue, options } = props;
  const { t } = useTranslation();
  const falseValue =
    options[0].value === trueValue ? options[1].value : options[0].value;
  const pickerOptions = options.map((option) => ({
    value: option.value,
    label: t(`${keyPrefix}.${option.value}`),
    icon: <option.Icon className="size-4" weight="duotone" />
  }));

  return (
    <AppearanceSection
      title={t(`${keyPrefix}.title`)}
      description={t(`${keyPrefix}.description`)}
    >
      <AppearanceOptionPicker
        value={value ? trueValue : falseValue}
        onValueChange={(selectedValue) => onChange(selectedValue === trueValue)}
        options={pickerOptions}
      />
    </AppearanceSection>
  );
}

export function createBooleanAppearanceOptionSection(
  config: Omit<BooleanAppearanceOptionSectionProps, 'value' | 'onChange'>
) {
  return function BooleanAppearanceSection(
    props: BooleanAppearanceSectionProps
  ) {
    return <BooleanAppearanceOptionSection {...config} {...props} />;
  };
}
