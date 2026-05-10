import { CalendarCheckIcon, ReceiptIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';

interface UseVisitsSectionProps {
  value: boolean;
  onChange: (useVisits: boolean) => void;
}

const USE_VISITS_OPTIONS = [
  {
    value: 'enabled',
    labelKey: 'settings.appearance.useVisits.enabled',
    Icon: CalendarCheckIcon
  },
  {
    value: 'disabled',
    labelKey: 'settings.appearance.useVisits.disabled',
    Icon: ReceiptIcon
  }
] as const;

export function UseVisitsSection(props: UseVisitsSectionProps) {
  const { t } = useTranslation();
  const currentValue = props.value ? 'enabled' : 'disabled';

  const handleValueChange = (value: string) => {
    props.onChange(value === 'enabled');
  };

  const options = USE_VISITS_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: <option.Icon className="size-4" weight="duotone" />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.useVisits.title')}
      description={t('settings.appearance.useVisits.description')}
    >
      <AppearanceOptionPicker
        value={currentValue}
        onValueChange={handleValueChange}
        options={options}
      />
    </AppearanceSection>
  );
}
