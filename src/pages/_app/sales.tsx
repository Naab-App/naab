import { PageLayout } from '@/components/common/page-layout';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';

export function SalesPage() {
  return (
    <PageLayout>
      <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full mb-3">
        <SalesStatsSection />
      </div>
      <SalesTableSection />
    </PageLayout>
  );
}
