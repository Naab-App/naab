import { TextAaIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { FONT_SIZE_OPTIONS } from '@/constants/pages/_app/settings';
import type { FontSize } from '@/stores/user-preferences';

interface FontSizeSectionProps {
  value: FontSize;
  onChange: (size: FontSize) => void;
}

const FONT_SIZE_ICON_SIZES: Record<FontSize, string> = {
  small: 'size-3.5',
  medium: 'size-4',
  large: 'size-5'
};

export function FontSizeSection(props: FontSizeSectionProps) {
  const { t } = useTranslation();

  const handleValueChange = (value: string) => {
    props.onChange(value as FontSize);
  };

  const options = FONT_SIZE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: <TextAaIcon className={FONT_SIZE_ICON_SIZES[option.value]} />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.fontSize.title')}
      description={t('settings.appearance.fontSize.description')}
      descriptionMobile={t('settings.appearance.fontSize.descriptionMobile')}
    >
      <AppearanceOptionPicker
        value={props.value}
        onValueChange={handleValueChange}
        options={options}
      />
    </AppearanceSection>
  );
}
