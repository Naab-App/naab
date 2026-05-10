import { DevicesIcon, KeyboardIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';

interface AlwaysShowNumpadSectionProps {
  value: boolean;
  onChange: (alwaysShowNumpad: boolean) => void;
}

const ALWAYS_SHOW_NUMPAD_OPTIONS = [
  {
    value: 'always',
    labelKey: 'settings.appearance.alwaysShowNumpad.always',
    Icon: KeyboardIcon
  },
  {
    value: 'responsive',
    labelKey: 'settings.appearance.alwaysShowNumpad.responsive',
    Icon: DevicesIcon
  }
] as const;

export function AlwaysShowNumpadSection(props: AlwaysShowNumpadSectionProps) {
  const { t } = useTranslation();
  const currentValue = props.value ? 'always' : 'responsive';

  const handleValueChange = (value: string) => {
    props.onChange(value === 'always');
  };

  const options = ALWAYS_SHOW_NUMPAD_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: <option.Icon className="size-4" weight="duotone" />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.alwaysShowNumpad.title')}
      description={t('settings.appearance.alwaysShowNumpad.description')}
    >
      <AppearanceOptionPicker
        value={currentValue}
        onValueChange={handleValueChange}
        options={options}
      />
    </AppearanceSection>
  );
}
