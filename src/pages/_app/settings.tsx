import { PageLayout } from '@/components/common/page-layout';
import { SettingsHeader, SettingsTabs } from '@/components/pages/_app/settings';
import { useSettings } from '@/hooks/pages/_app/settings';

export function SettingsPage() {
  const settings = useSettings();

  const settingsTabsProps = { settings };

  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full">
        <SettingsHeader />
        <div className="flex-1 min-h-0">
          <SettingsTabs props={settingsTabsProps} />
        </div>
      </div>
    </PageLayout>
  );
}
