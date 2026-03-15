import { getRouteApi } from '@tanstack/react-router';
import { SettingsTabs } from '@/components/pages/_app/settings/settings-tabs';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import { useSettings } from '@/hooks/pages/_app/settings/settings';

const routeApi = getRouteApi('/_app/settings');

export function SettingsPage() {
  const loaderData = routeApi.useLoaderData();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: loaderData.showInitialSkeleton
  });
  const settings = useSettings();

  return (
    <div className="flex flex-col h-full w-full">
      <div className="flex-1 min-h-0">
        <SettingsTabs
          settings={settings}
          showInitialSkeleton={showInitialSkeleton}
        />
      </div>
    </div>
  );
}
