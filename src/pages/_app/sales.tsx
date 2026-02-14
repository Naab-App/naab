import { PermissionGate } from '@/components/common/permission-gate';
import { ExportDialog } from '@/components/dialogts/pages/_app/reports/export-dialog';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useSalesTableSection } from '@/hooks/pages/_app/sales/sales-table-section';

export function SalesPage() {
  const exportDialog = useExportDialog({ defaultEntityType: 'invoices' });
  const salesTableSection = useSalesTableSection({
    onOpenExportDialog: exportDialog.openDialog
  });

  return (
    <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
      <div className="flex flex-col h-full overflow-hidden">
        <div className="hidden md:flex md:flex-col md:gap-y-6 md:px-6 md:pt-6 w-full shrink-0 md:mb-3">
          <SalesStatsSection />
        </div>
        <div className="flex-1 min-h-0">
          <SalesTableSection salesTableSection={salesTableSection} />
        </div>
        <ExportDialog exportDialog={exportDialog} />
      </div>
    </PermissionGate>
  );
}
