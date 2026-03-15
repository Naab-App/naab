import { Suspense } from 'react';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { getRouteApi } from '@tanstack/react-router';
import { ClinicStatsSection } from '@/components/pages/_app/clinic/clinic-stats-section';
import { ClinicTableSection } from '@/components/pages/_app/clinic/clinic-table-section';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';

const routeApi = getRouteApi('/_app/clinic');

function ClinicPageFallback() {
  return (
    <div className="flex items-center justify-center h-full w-full">
      <LoadingSpinner size="lg" />
    </div>
  );
}

export function ClinicPage() {
  const loaderData = routeApi.useLoaderData();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: loaderData.showInitialSkeleton
  });

  return (
    <Suspense fallback={<ClinicPageFallback />}>
      <div className="flex flex-col h-full min-h-0 w-full">
        <div className="flex gap-y-6 pt-6 w-full shrink-0">
          <ClinicStatsSection
            showInitialSkeleton={showInitialSkeleton}
          />
        </div>
        <ClinicTableSection showInitialSkeleton={showInitialSkeleton} />
      </div>
    </Suspense>
  );
}
