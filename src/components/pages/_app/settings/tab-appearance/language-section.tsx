import type { LanguagePreference } from '@/integrations/i18n/config';
import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { LanguageTabIcon } from '@/components/pages/_app/settings/tab-appearance/language-tab-icon';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { LANGUAGE_OPTIONS } from '@/constants/pages/_app/settings';

interface LanguageSectionProps {
  value: LanguagePreference;
  onChange: (language: LanguagePreference) => void;
}

export function LanguageSection(props: LanguageSectionProps) {
  const { t } = useTranslation();
  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value as LanguagePreference);
    }
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.language.title')}
      description={t('settings.appearance.language.description')}
    >
      <Tabs value={props.value} onValueChange={handleValueChange}>
        <TabsList animated={false}>
          {LANGUAGE_OPTIONS.map((option) => (
            <TabsTab key={option.value} value={option.value}>
              <LanguageTabIcon option={option} />
              <span>{option.nativeLabel || t(option.labelKey)}</span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
