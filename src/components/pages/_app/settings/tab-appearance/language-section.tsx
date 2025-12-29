import type { Locale } from '@/integrations/i18n/config';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { LANGUAGE_OPTIONS } from '@/constants/pages/_app/settings';

interface LanguageSectionProps {
  value: Locale;
  onChange: (language: Locale) => void;
}

interface LanguageSectionComponentProps {
  props: LanguageSectionProps;
}

export function LanguageSection(props: LanguageSectionComponentProps) {
  const sectionProps = props.props;
  const { t } = useTranslation();

  const appearanceSectionProps = {
    title: t('settings.appearance.language.title'),
    description: t('settings.appearance.language.description')
  };

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      sectionProps.onChange(value as Locale);
    }
  };

  return (
    <AppearanceSection props={appearanceSectionProps}>
      <Tabs value={sectionProps.value} onValueChange={handleValueChange}>
        <TabsList>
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
