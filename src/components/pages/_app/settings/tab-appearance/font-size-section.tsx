import { TextAaIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { FONT_SIZE_OPTIONS } from '@/constants/pages/_app/settings';
import type { FontSize } from '@/stores/user-preferences';

interface FontSizeSectionProps {
  value: FontSize;
  onChange: (size: FontSize) => void;
}

interface FontSizeSectionComponentProps {
  props: FontSizeSectionProps;
}

const FONT_SIZE_ICON_SIZES: Record<FontSize, string> = {
  small: 'size-3.5',
  medium: 'size-4',
  large: 'size-5'
};

export function FontSizeSection(props: FontSizeSectionComponentProps) {
  const sectionProps = props.props;
  const { t } = useTranslation();

  const appearanceSectionProps = {
    title: t('settings.appearance.fontSize.title'),
    description: t('settings.appearance.fontSize.description')
  };

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      sectionProps.onChange(value as FontSize);
    }
  };

  return (
    <AppearanceSection props={appearanceSectionProps}>
      <Tabs value={sectionProps.value} onValueChange={handleValueChange}>
        <TabsList>
          {FONT_SIZE_OPTIONS.map((option) => (
            <TabsTab key={option.value} value={option.value}>
              <TextAaIcon className={FONT_SIZE_ICON_SIZES[option.value]} />
              <span>{t(option.labelKey as any)}</span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
