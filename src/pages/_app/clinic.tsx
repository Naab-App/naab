import { PageLayout } from '@/components/common/page-layout';
import { ClinicStatsSection } from '@/components/pages/_app/clinic/clinic-stats-section';
import { ClinicTableSection } from '@/components/pages/_app/clinic/clinic-table-section';

export function ClinicPage() {
  return (
    <PageLayout>
      <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full">
        <ClinicStatsSection />
      </div>
      <ClinicTableSection />
    </PageLayout>
  );
}
