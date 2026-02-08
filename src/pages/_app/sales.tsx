import { PageLayout } from '@/components/common/page-layout';
import { PermissionGate } from '@/components/common/permission-gate';
import { ExportDialog } from '@/components/pages/_app/reports';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports';

export function SalesPage() {
  const exportDialog = useExportDialog({ defaultEntityType: 'invoices' });

  return (
    <PageLayout>
      <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
        <div className="flex flex-col h-full overflow-hidden">
          <div className="hidden md:flex md:flex-col md:gap-y-6 md:px-6 md:pt-6 w-full shrink-0 md:mb-3">
            <SalesStatsSection />
          </div>
          <div className="flex-1 min-h-0">
            <SalesTableSection
              onOpenExportDialog={exportDialog.openDialog}
            />
          </div>
          <ExportDialog exportDialog={exportDialog} />
        </div>
      </PermissionGate>
    </PageLayout>
  );
}
