import type { Locale } from '@/integrations/i18n/config';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { LANGUAGE_OPTIONS } from '@/constants/pages/_app/settings';

interface LanguageSectionProps {
  value: Locale;
  onChange: (language: Locale) => void;
}

export function LanguageSection(props: LanguageSectionProps) {
  const { t } = useTranslation();
  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value as Locale);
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
              <div className="flex h-4 w-5 shrink-0 items-center justify-center overflow-hidden rounded-sm">
                <img
                  src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${option.countryCode}.svg`}
                  alt={option.nativeLabel}
                  className="size-full object-cover"
                />
              </div>
              <span>{option.nativeLabel}</span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
