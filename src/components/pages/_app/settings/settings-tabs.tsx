import type { ReactNode } from 'react';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import { TabAppearance } from '@/components/pages/_app/settings/tab-appearance/tab-appearance';
import { TabBilling } from '@/components/pages/_app/settings/tab-billing/tab-billing';
import { TabClinic } from '@/components/pages/_app/settings/tab-clinic/tab-clinic';
import { TabProfile } from '@/components/pages/_app/settings/tab-profile/tab-profile';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import type { CurrencyConversionSettingsHook } from '@/hooks/pages/_app/settings/currency-conversion-settings';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';

interface SettingsTabsProps {
  settings: SettingsHook;
  profile: ProfileHook;
  clinic: ClinicSettingsHook;
  currencyConversion: CurrencyConversionSettingsHook;
}

export function SettingsTabs(props: SettingsTabsProps) {
  const { t } = useTranslation();
  const tabs: Tab[] = [
    { label: t('settings.tabs.profile'), value: 'profile' },
    { label: t('settings.tabs.clinic'), value: 'clinic' },
    { label: t('settings.tabs.appearance'), value: 'appearance' },
    ...(props.settings.canAccessBilling
      ? [{ label: t('settings.tabs.billing'), value: 'billing' as const }]
      : [])
  ];
  const handleTabChange = (value: string) => {
    if (value === props.settings.activeTab) {
      return;
    }
    const nextTab = value as SettingsTab;
    props.settings.setActiveTab(nextTab);
  };
  const profileTab = <TabProfile profile={props.profile} />;
  const comingSoon = (
    <div className="py-8 text-center text-text-secondary">
      {t('settings.comingSoon')}
    </div>
  );
  const tabContentByValue: Record<SettingsTab, ReactNode> = {
    profile: profileTab,
    clinic: (
      <TabClinic
        clinic={props.clinic}
        currencyConversion={props.currencyConversion}
      />
    ),
    appearance: <TabAppearance settings={props.settings} />,
    notifications: comingSoon,
    security: comingSoon,
    billing: props.settings.canAccessBilling ? <TabBilling /> : profileTab
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="shrink-0 px-4">
        <Tabs
          tabs={tabs}
          activeTab={props.settings.activeTab}
          onTabChange={handleTabChange}
          showAllTab={false}
        />
      </div>
      <div
        className={
          props.settings.activeTab === 'appearance'
            ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
            : 'min-h-0 flex-1 overflow-y-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
        }
      >
        {tabContentByValue[props.settings.activeTab] ?? profileTab}
      </div>
    </div>
  );
}
