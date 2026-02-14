import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';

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

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value === 'hidden');
    }
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.hideNumbers.title')}
      description={t('settings.appearance.hideNumbers.description')}
    >
      <Tabs value={currentValue} onValueChange={handleValueChange}>
        <TabsList>
          {HIDE_NUMBERS_OPTIONS.map((option) => (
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
