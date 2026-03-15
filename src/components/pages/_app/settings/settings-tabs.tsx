import type { SettingsTab } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import { TabAppearance } from '@/components/pages/_app/settings/tab-appearance/tab-appearance';
import { TabBilling } from '@/components/pages/_app/settings/tab-billing/tab-billing';
import { TabClinic } from '@/components/pages/_app/settings/tab-clinic/tab-clinic';
import { TabProfile } from '@/components/pages/_app/settings/tab-profile/tab-profile';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';

interface SettingsTabsProps {
  settings: SettingsHook;
  showInitialSkeleton?: boolean;
}

export function SettingsTabs(props: SettingsTabsProps) {
  const { t } = useTranslation();
  const tabs: Tab[] = [
    { label: t('settings.tabs.profile'), value: 'profile' },
    { label: t('settings.tabs.clinic'), value: 'clinic' },
    { label: t('settings.tabs.appearance'), value: 'appearance' },
    { label: t('settings.tabs.billing'), value: 'billing' }
  ];
  const handleTabChange = (value: string) => {
    if (value === props.settings.activeTab) {
      return;
    }
    const nextTab = value as SettingsTab;
    props.settings.setActiveTab(nextTab);
  };
  const renderTabContent = () => {
    switch (props.settings.activeTab) {
      case 'profile':
        return <TabProfile />;
      case 'clinic':
        return <TabClinic />;
      case 'appearance':
        return <TabAppearance settings={props.settings} />;
      case 'notifications':
        return (
          <div className="py-8 text-center text-text-secondary">
            {t('settings.comingSoon')}
          </div>
        );
      case 'security':
        return (
          <div className="py-8 text-center text-text-secondary">
            {t('settings.comingSoon')}
          </div>
        );
      case 'billing':
        return <TabBilling showInitialSkeleton={props.showInitialSkeleton} />;
      default:
        return <TabProfile />;
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden px-4">
      <Tabs
        tabs={tabs}
        activeTab={props.settings.activeTab}
        onTabChange={handleTabChange}
        showAllTab={false}
      />
      <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {renderTabContent()}
      </div>
    </div>
  );
}
