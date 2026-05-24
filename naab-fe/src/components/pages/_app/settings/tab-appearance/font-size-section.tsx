import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { useFontSizeSection } from '@/hooks/pages/_app/settings/tab-appearance/font-size-section';
import type { FontSize } from '@/stores/user-preferences';

interface FontSizeSectionProps {
  value: FontSize;
  onChange: (size: FontSize) => void;
}

export function FontSizeSection(props: FontSizeSectionProps) {
  const fontSizeSection = useFontSizeSection(props);

  return (
    <SettingsDescriptionRow
      title={fontSizeSection.t('settings.appearance.fontSize.title')}
      description={fontSizeSection.t('settings.appearance.fontSize.description')}
      descriptionMobile={fontSizeSection.t(
        'settings.appearance.fontSize.descriptionMobile'
      )}
    >
      <AppearanceOptionPicker
        value={props.value}
        onValueChange={fontSizeSection.handleValueChange}
        options={fontSizeSection.options}
      />
    </SettingsDescriptionRow>
  );
}
