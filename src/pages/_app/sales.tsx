import { PageLayout } from '@/components/common/page-layout';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { usePermissions } from '@/hooks/common';

export function SalesPage() {
  const { isDentist } = usePermissions();

  return (
    <PageLayout>
      {isDentist && (
        <div className="flex flex-col gap-y-4 md:gap-y-6 p-4 md:p-6 pb-0 w-full">
          <SalesStatsSection />
        </div>
      )}
      <SalesTableSection />
    </PageLayout>
  );
}
