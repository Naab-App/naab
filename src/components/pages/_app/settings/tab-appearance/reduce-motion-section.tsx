import { ProhibitIcon, SparkleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';

interface ReduceMotionSectionProps {
  value: boolean;
  onChange: (reduceMotion: boolean) => void;
}

const REDUCE_MOTION_OPTIONS = [
  {
    value: 'enabled',
    labelKey: 'settings.appearance.reduceMotion.enabled',
    Icon: SparkleIcon
  },
  {
    value: 'reduced',
    labelKey: 'settings.appearance.reduceMotion.reduced',
    Icon: ProhibitIcon
  }
] as const;

export function ReduceMotionSection(props: ReduceMotionSectionProps) {
  const { t } = useTranslation();
  const currentValue = props.value ? 'reduced' : 'enabled';

  const handleValueChange = (value: string) => {
    props.onChange(value === 'reduced');
  };

  const options = REDUCE_MOTION_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: <option.Icon className="size-4" weight="duotone" />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.reduceMotion.title')}
      description={t('settings.appearance.reduceMotion.description')}
    >
      <AppearanceOptionPicker
        value={currentValue}
        onValueChange={handleValueChange}
        options={options}
      />
    </AppearanceSection>
  );
}
