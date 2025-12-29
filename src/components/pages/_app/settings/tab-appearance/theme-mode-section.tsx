import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { THEME_MODE_OPTIONS } from '@/constants/pages/_app/settings';
import type { ThemeMode } from '@/stores/user-preferences';

interface ThemeModeSectionProps {
  value: ThemeMode;
  onChange: (theme: ThemeMode) => void;
}

interface ThemeModeSectionComponentProps {
  props: ThemeModeSectionProps;
}

const THEME_ICONS = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon
};

export function ThemeModeSection(props: ThemeModeSectionComponentProps) {
  const sectionProps = props.props;
  const { t } = useTranslation();

  const appearanceSectionProps = {
    title: t('settings.appearance.themeMode.title'),
    description: t('settings.appearance.themeMode.description')
  };

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      sectionProps.onChange(value as ThemeMode);
    }
  };

  return (
    <AppearanceSection props={appearanceSectionProps}>
      <Tabs value={sectionProps.value} onValueChange={handleValueChange}>
        <TabsList>
          {THEME_MODE_OPTIONS.map((option) => {
            const IconComponent = THEME_ICONS[option.value];
            return (
              <TabsTab key={option.value} value={option.value}>
                <IconComponent className="size-4" weight="duotone" />
                <span>{t(option.labelKey as any)}</span>
              </TabsTab>
            );
          })}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
