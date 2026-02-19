import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';

interface HideNumbersSectionProps {
  value: boolean;
  onChange: (hideNumbers: boolean) => void;
}

const HIDE_NUMBERS_OPTIONS = [
  {
    value: 'visible',
    labelKey: 'settings.appearance.hideNumbers.visible',
    Icon: EyeIcon
  },
  {
    value: 'hidden',
    labelKey: 'settings.appearance.hideNumbers.hidden',
    Icon: EyeSlashIcon
  }
] as const;

export function HideNumbersSection(props: HideNumbersSectionProps) {
  const { t } = useTranslation();
  const currentValue = props.value ? 'hidden' : 'visible';

  const handleValueChange = (value: string) => {
    props.onChange(value === 'hidden');
  };

  const options = HIDE_NUMBERS_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: <option.Icon className="size-4" weight="duotone" />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.hideNumbers.title')}
      description={t('settings.appearance.hideNumbers.description')}
    >
      <AppearanceOptionPicker
        value={currentValue}
        onValueChange={handleValueChange}
        options={options}
      />
    </AppearanceSection>
  );
}
