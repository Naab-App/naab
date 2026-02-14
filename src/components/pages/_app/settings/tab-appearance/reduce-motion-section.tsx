import { ProhibitIcon, SparkleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';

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

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value === 'reduced');
    }
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.reduceMotion.title')}
      description={t('settings.appearance.reduceMotion.description')}
    >
      <Tabs value={currentValue} onValueChange={handleValueChange}>
        <TabsList>
          {REDUCE_MOTION_OPTIONS.map((option) => (
            <TabsTab key={option.value} value={option.value}>
              <option.Icon className="size-4" weight="duotone" />
              <span>{t(option.labelKey)}</span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
