import type { SettingsTab } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';

import { TabAppearance } from './tab-appearance';
import { TabBilling } from './tab-billing';
import { TabProfile } from './tab-profile';
import { type Tab, Tabs } from '@/components/common/tabs';
import type { SettingsHook } from '@/hooks/pages/_app/settings';

interface SettingsTabsProps {
  settings: SettingsHook;
}

interface SettingsTabsComponentProps {
  props: SettingsTabsProps;
}

export function SettingsTabs(props: SettingsTabsComponentProps) {
  const tabsProps = props.props;
  const { t } = useTranslation();

  const tabs: Tab[] = [
    {
      label: t('settings.tabs.profile'),
      value: 'profile'
    },
    {
      label: t('settings.tabs.appearance'),
      value: 'appearance'
    },
    {
      label: t('settings.tabs.billing'),
      value: 'billing'
    }
  ];

  const handleTabChange = (value: string) => {
    if (value === tabsProps.settings.activeTab) {
      return;
    }

    const nextTab = value as SettingsTab;
    const isLeavingAppearance =
      tabsProps.settings.activeTab === 'appearance' &&
      nextTab !== 'appearance';

    if (isLeavingAppearance && tabsProps.settings.isDirty) {
      const shouldLeave = window.confirm(t('settings.leaveWarning'));
      if (!shouldLeave) {
        return;
      }
      tabsProps.settings.handleCancel();
    }

    tabsProps.settings.setActiveTab(nextTab);
  };

  const commonTabsProps = {
    tabs,
    activeTab: tabsProps.settings.activeTab,
    onTabChange: handleTabChange,
    showAllTab: false
  };

  const tabAppearanceProps = {
    settings: tabsProps.settings
  };

  const renderTabContent = () => {
    switch (tabsProps.settings.activeTab) {
      case 'profile':
        return <TabProfile />;
      case 'appearance':
        return <TabAppearance props={tabAppearanceProps} />;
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
        return <TabBilling />;
      default:
        return <TabProfile />;
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Tabs props={commonTabsProps} />
      <div className="flex-1 min-h-0 overflow-y-auto">{renderTabContent()}</div>
    </div>
  );
}
