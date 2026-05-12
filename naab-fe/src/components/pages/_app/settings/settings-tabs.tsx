import type { ReactNode } from 'react';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import { TabAiAssistant } from '@/components/pages/_app/settings/tab-ai-assistant/tab-ai-assistant';
import { TabAppearance } from '@/components/pages/_app/settings/tab-appearance/tab-appearance';
import { TabBilling } from '@/components/pages/_app/settings/tab-billing/tab-billing';
import { TabClinic } from '@/components/pages/_app/settings/tab-clinic/tab-clinic';
import { TabProfile } from '@/components/pages/_app/settings/tab-profile/tab-profile';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';

interface SettingsTabsProps {
  settings: SettingsHook;
  profile: ProfileHook;
  clinic: ClinicSettingsHook;
  billing: BillingHook;
}

export function SettingsTabs(props: SettingsTabsProps) {
  const { t } = useTranslation();
  const tabs: Tab[] = [
    { label: t('settings.tabs.profile'), value: 'profile' },
    { label: t('settings.tabs.clinic'), value: 'clinic' },
    { label: t('settings.tabs.appearance'), value: 'appearance' },
    {
      label: t('settings.tabs.aiAssistant', { defaultValue: 'AI Assistant' }),
      value: 'aiAssistant'
    },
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
    clinic: <TabClinic clinic={props.clinic} />,
    appearance: <TabAppearance settings={props.settings} />,
    aiAssistant: <TabAiAssistant />,
    notifications: comingSoon,
    security: comingSoon,
    billing: props.settings.canAccessBilling ? (
      <TabBilling billing={props.billing} />
    ) : (
      profileTab
    )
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
            : 'min-h-0 flex-1 overflow-y-auto px-4 scrollbar-none [&::-webkit-scrollbar]:hidden'
        }
      >
        {tabContentByValue[props.settings.activeTab] ?? profileTab}
      </div>
    </div>
  );
}
