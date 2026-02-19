import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { THEME_MODE_OPTIONS } from '@/constants/pages/_app/settings';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { ThemeMode } from '@/stores/user-preferences';

interface ThemeModeSectionProps {
  value: ThemeMode;
  onChange: (theme: ThemeMode) => void;
}

const THEME_ICONS: Record<string, typeof SunIcon> = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon
};

export function ThemeModeSection(props: ThemeModeSectionProps) {
  const { t } = useTranslation();
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canChangeTheme = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const isPermissionDenied = isPermissionsReady && !canChangeTheme;

  const handleValueChange = (value: string) => {
    if (isPermissionDenied) return;
    props.onChange(value as ThemeMode);
  };

  const options = THEME_MODE_OPTIONS.map((option) => {
    const IconComponent = THEME_ICONS[option.value];

    return {
      value: option.value,
      label: t(option.labelKey),
      icon: IconComponent ? (
        <IconComponent className="size-4" weight="duotone" />
      ) : undefined
    };
  });

  return (
    <AppearanceSection
      title={t('settings.appearance.themeMode.title')}
      description={t('settings.appearance.themeMode.description')}
    >
      <AppearanceOptionPicker
        value={props.value}
        onValueChange={handleValueChange}
        options={options}
        disabled={isPermissionDenied}
      />
    </AppearanceSection>
  );
}
