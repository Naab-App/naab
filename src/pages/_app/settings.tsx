import { SettingsTabs } from '@/components/pages/_app/settings/settings-tabs';
import { useSettings } from '@/hooks/pages/_app/settings/settings';

export function SettingsPage() {
  const settings = useSettings();

  return (
    <div className="flex flex-col h-full w-full">
      {' '}
      <div className="flex-1 min-h-0">
        {' '}
        <SettingsTabs settings={settings} />{' '}
      </div>{' '}
    </div>
  );
}
