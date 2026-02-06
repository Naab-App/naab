import type { LanguageOption } from '@/@types/pages/_app/settings';
import type { LanguagePreference } from '@/integrations/i18n/config';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { LANGUAGE_OPTIONS } from '@/constants/pages/_app/settings';

interface LanguageSectionProps {
  value: LanguagePreference;
  onChange: (language: LanguagePreference) => void;
}

function LanguageTabIcon(props: { option: LanguageOption }) {
  if (props.option.icon) {
    const IconComponent = props.option.icon;
    return <IconComponent className="size-4" weight="duotone" />;
  }

  return (
    <div className="flex h-4 w-5 shrink-0 items-center justify-center overflow-hidden rounded-sm">
      <img
        src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${props.option.countryCode}.svg`}
        alt={props.option.nativeLabel}
        className="size-full object-cover"
      />
    </div>
  );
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
              <span>
                {option.nativeLabel || t(option.labelKey as never)}
              </span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
