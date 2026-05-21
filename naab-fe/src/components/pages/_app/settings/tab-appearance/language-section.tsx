import type { LanguagePreference } from '@/integrations/i18n/config';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { LanguageTabIcon } from '@/components/pages/_app/settings/tab-appearance/language-tab-icon';
import { LANGUAGE_OPTIONS } from '@/constants/pages/_app/settings';

interface LanguageSectionProps {
  value: LanguagePreference;
  onChange: (language: LanguagePreference) => void;
}

export function LanguageSection(props: LanguageSectionProps) {
  const { t } = useTranslation();

  const handleValueChange = (value: string) => {
    props.onChange(value as LanguagePreference);
  };

  const options = LANGUAGE_OPTIONS.map((option) => ({
    value: option.value,
    label: option.nativeLabel || t(option.labelKey),
    icon: <LanguageTabIcon option={option} />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.language.title')}
      description={t('settings.appearance.language.description')}
      descriptionMobile={t('settings.appearance.language.descriptionMobile')}
    >
      <AppearanceOptionPicker
        value={props.value}
        onValueChange={handleValueChange}
        options={options}
        animatedTabs={false}
      />
    </AppearanceSection>
  );
}
