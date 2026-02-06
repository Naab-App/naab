import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AppearanceSection } from './appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import { PERMISSIONS } from '@/constants/core/permissions';
import { THEME_MODE_OPTIONS } from '@/constants/pages/_app/settings';
import { usePermissions } from '@/hooks/common';
import type { ThemeMode } from '@/stores/user-preferences';

interface ThemeModeSectionProps {
  value: ThemeMode;
  onChange: (theme: ThemeMode) => void;
}

const THEME_ICONS = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon
};

export function ThemeModeSection(props: ThemeModeSectionProps) {
  const { t } = useTranslation();
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canChangeTheme = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const isPermissionDenied = isPermissionsReady && !canChangeTheme;

  const handleValueChange = (value: string | number | null) => {
    if (isPermissionDenied) return;
    if (value) {
      props.onChange(value as ThemeMode);
    }
  };
  return (
    <AppearanceSection
      title={t('settings.appearance.themeMode.title')}
      description={t('settings.appearance.themeMode.description')}
    >
      <Tabs value={props.value} onValueChange={handleValueChange}>
        <TabsList>
          {THEME_MODE_OPTIONS.map((option) => {
            const IconComponent = THEME_ICONS[option.value];
            return (
              <TabsTab
                key={option.value}
                value={option.value}
                disabled={isPermissionDenied}
                title={
                  isPermissionDenied ? t('errors.permissionDenied') : undefined
                }
              >
                <IconComponent className="size-4" weight="duotone" />
                <span>{t(option.labelKey as never)}</span>
              </TabsTab>
            );
          })}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
