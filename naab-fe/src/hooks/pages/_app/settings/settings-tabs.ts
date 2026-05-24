import { useCallback, useMemo } from 'react';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';
import { type Tab } from '@/components/common/custom-tabs';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';
import { cn } from '@/utils/common/cn';

const SETTINGS_TAB_VALUES: ReadonlySet<SettingsTab> = new Set([
  'profile',
  'appearance',
  'notifications',
  'security',
  'billing',
  'clinic'
]);

const SETTINGS_VISIBLE_TAB_DEFINITIONS: ReadonlyArray<{
  labelKey: `settings.tabs.${string}`;
  value: SettingsTab;
  requiresBilling?: true;
}> = [
  { labelKey: 'settings.tabs.profile', value: 'profile' },
  { labelKey: 'settings.tabs.clinic', value: 'clinic' },
  { labelKey: 'settings.tabs.appearance', value: 'appearance' },
  { labelKey: 'settings.tabs.billing', value: 'billing', requiresBilling: true }
];

export interface SettingsTabsParams {
  settings: SettingsHook;
  profile: ProfileHook;
  clinic: ClinicSettingsHook;
  billing: BillingHook;
}

export function isSettingsTab(value: string): value is SettingsTab {
  return SETTINGS_TAB_VALUES.has(value as SettingsTab);
}

export function useSettingsTabs(params: SettingsTabsParams) {
  const { t } = useTranslation();
  const settings = params.settings;

  const tabs: Tab[] = useMemo(
    () =>
      SETTINGS_VISIBLE_TAB_DEFINITIONS.filter(
        (tab) => !tab.requiresBilling || settings.canAccessBilling
      ).map((tab) => ({
        label: t(tab.labelKey),
        value: tab.value
      })),
    [settings.canAccessBilling, t]
  );

  const handleTabChange = useCallback(
    (value: string) => {
      if (!isSettingsTab(value) || value === settings.activeTab) {
        return;
      }

      settings.setActiveTab(value);
    },
    [settings]
  );

  const isAppearanceTab = settings.activeTab === 'appearance';
  const contentPanelClassName = cn(
    'min-h-0 flex-1',
    isAppearanceTab
      ? 'flex flex-col overflow-hidden'
      : 'overflow-y-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
  );

  return {
    activeTab: settings.activeTab,
    canAccessBilling: settings.canAccessBilling,
    contentPanelClassName,
    handleTabChange,
    tabs
  };
}
