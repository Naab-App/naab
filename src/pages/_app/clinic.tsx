import { Suspense } from 'react';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { PageLayout } from '@/components/common/page-layout';
import { ClinicStatsSection } from '@/components/pages/_app/clinic/clinic-stats-section';
import { ClinicTableSection } from '@/components/pages/_app/clinic/clinic-table-section';

function ClinicPageFallback() {
  return (
    <div className="flex items-center justify-center h-full w-full">
      <LoadingSpinner size="lg" />
    </div>
  );
}

export function ClinicPage() {
  return (
    <PageLayout>
      <Suspense fallback={<ClinicPageFallback />}>
        <div className="flex flex-col h-full min-h-0 w-full">
          <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full shrink-0">
            <ClinicStatsSection />
          </div>
          <ClinicTableSection />
        </div>
      </Suspense>
    </PageLayout>
  );
}
