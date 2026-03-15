import { PermissionGate } from '@/components/common/permission-gate';
import { getRouteApi } from '@tanstack/react-router';
import { TreasuryStatsSection } from '@/components/pages/_app/treasury/treasury-stats-section';
import { TreasuryTableSection } from '@/components/pages/_app/treasury/treasury-table-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';

const routeApi = getRouteApi('/_app/treasury');

export function TreasuryPage() {
  const loaderData = routeApi.useLoaderData();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: loaderData.showInitialSkeleton
  });

  return (
    <PermissionGate permission={PERMISSIONS.TREASURY_READ}>
      <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full">
        <TreasuryStatsSection showInitialSkeleton={showInitialSkeleton} />
      </div>
      <TreasuryTableSection showInitialSkeleton={showInitialSkeleton} />
    </PermissionGate>
  );
}
