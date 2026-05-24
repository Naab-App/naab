import { useTranslation } from 'react-i18next';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import { Tabs } from '@/components/common/custom-tabs';
import { TabAppearance } from '@/components/pages/_app/settings/tab-appearance/tab-appearance';
import { TabBilling } from '@/components/pages/_app/settings/tab-billing/tab-billing';
import { TabClinic } from '@/components/pages/_app/settings/tab-clinic/tab-clinic';
import { TabProfile } from '@/components/pages/_app/settings/tab-profile/tab-profile';
import {
  type SettingsTabsParams,
  useSettingsTabs
} from '@/hooks/pages/_app/settings/settings-tabs';

interface SettingsTabsProps extends SettingsTabsParams {}

interface SettingsTabContentProps {
  params: SettingsTabsParams;
  activeTab: SettingsTab;
  canAccessBilling: boolean;
}

function SettingsComingSoon() {
  const { t } = useTranslation();

  return (
    <div className="py-8 text-center text-text-secondary">
      {t('settings.comingSoon')}
    </div>
  );
}

function SettingsTabContent(props: SettingsTabContentProps) {
  switch (props.activeTab) {
    case 'clinic':
      return <TabClinic clinic={props.params.clinic} />;
    case 'appearance':
      return <TabAppearance settings={props.params.settings} />;
    case 'billing':
      return props.canAccessBilling ? (
        <TabBilling billing={props.params.billing} />
      ) : (
        <SettingsComingSoon />
      );
    case 'notifications':
    case 'security':
      return <SettingsComingSoon />;
    default:
      return <TabProfile profile={props.params.profile} />;
  }
}

export function SettingsTabs(props: SettingsTabsProps) {
  const settingsTabs = useSettingsTabs(props);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="shrink-0 px-4">
        <Tabs
          tabs={settingsTabs.tabs}
          activeTab={settingsTabs.activeTab}
          onTabChange={settingsTabs.handleTabChange}
          showAllTab={false}
        />
      </div>
      <div className={settingsTabs.contentPanelClassName}>
        <SettingsTabContent
          params={props}
          activeTab={settingsTabs.activeTab}
          canAccessBilling={settingsTabs.canAccessBilling}
        />
      </div>
    </div>
  );
}
