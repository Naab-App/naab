import { PermissionGate } from '@/components/common/permission-gate';
import { ExportDialog } from '@/components/dialogts/pages/_app/reports/export-dialog';
import { getRouteApi } from '@tanstack/react-router';
import { SalesStatsSection } from '@/components/pages/_app/sales/sales-stats-section/sales-stats-section';
import { SalesTableSection } from '@/components/pages/_app/sales/sales-table-section/sales-table-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useSalesTableSection } from '@/hooks/pages/_app/sales/sales-table-section';

const routeApi = getRouteApi('/_app/sales');

export function SalesPage() {
  const loaderData = routeApi.useLoaderData();
  const exportDialog = useExportDialog({
    defaultEntityType: 'invoices',
    hideEntityTypeSelector: true
  });
  const salesTableSection = useSalesTableSection({
    onOpenExportDialog: exportDialog.openDialog
  });

  return (
    <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex gap-y-6 pt-6 w-full shrink-0 mb-3">
          <SalesStatsSection showInitialSkeleton={loaderData.showInitialSkeleton} />
        </div>
        <div className="flex-1 min-h-0">
          <SalesTableSection
            salesTableSection={salesTableSection}
            showInitialSkeleton={loaderData.showInitialSkeleton}
          />
        </div>
        <ExportDialog exportDialog={exportDialog} />
      </div>
    </PermissionGate>
  );
}
