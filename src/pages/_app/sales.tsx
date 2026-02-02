import { PermissionGate } from '@/components/common/permission-gate';
import { PageLayout } from '@/components/common/page-layout';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { PERMISSIONS } from '@/constants/core/permissions';

export function SalesPage() {
  return (
    <PageLayout>
      <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
        <div className="flex flex-col h-full overflow-hidden">
          <div className="shrink-0 flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full mb-3">
            <SalesStatsSection />
          </div>
          <div className="flex-1 min-h-0">
            <SalesTableSection />
          </div>
        </div>
      </PermissionGate>
    </PageLayout>
  );
}
