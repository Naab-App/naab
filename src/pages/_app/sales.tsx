import { PageLayout } from '@/components/common/page-layout';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { usePermissions } from '@/hooks/common';

export function SalesPage() {
  const { isDentist } = usePermissions();

  return (
    <PageLayout>
      {isDentist && (
        <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full">
          <SalesStatsSection />
        </div>
      )}
      <SalesTableSection />
    </PageLayout>
  );
}
