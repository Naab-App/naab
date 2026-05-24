import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { useSidebarSection } from '@/hooks/pages/_app/settings/tab-appearance/sidebar-section';
import type { SidebarPreference } from '@/stores/user-preferences';

interface SidebarSectionProps {
  value: SidebarPreference;
  onChange: (sidebar: SidebarPreference) => void;
}

export function SidebarSection(props: SidebarSectionProps) {
  const sidebarSection = useSidebarSection(props);

  return (
    <SettingsDescriptionRow
      title={sidebarSection.t('settings.appearance.sidebar.title')}
      description={sidebarSection.t('settings.appearance.sidebar.description')}
      descriptionMobile={sidebarSection.t(
        'settings.appearance.sidebar.descriptionMobile'
      )}
    >
      <AppearanceOptionPicker
        value={props.value}
        onValueChange={sidebarSection.handleValueChange}
        options={sidebarSection.options}
      />
    </SettingsDescriptionRow>
  );
}
