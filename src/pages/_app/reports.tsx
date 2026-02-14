import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { PermissionGate } from '@/components/common/permission-gate';
import { ExportDialog } from '@/components/dialogts/pages/_app/reports/export-dialog';
import { ReportsTable } from '@/components/pages/_app/reports/reports-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useReportsTable } from '@/hooks/pages/_app/reports/reports-table';

export function ReportsPage() {
  const exportDialog = useExportDialog();

  const reportsTable = useReportsTable({
    onOpenExportDialog: exportDialog.openDialog
  });

  const handleTabPrefetch = async (
    value: Parameters<typeof reportsTable.handleTabFilterChange>[0]
  ) => {
    const entityType = value === 'all' ? undefined : value;
    await queryClient.ensureQueryData(
      api.exports.queryOptions.list({
        page: 1,
        limit: 10,
        entityType
      })
    );
  };

  return (
    <PermissionGate
      anyOf={[PERMISSIONS.PAYMENTS_READ, PERMISSIONS.INVOICES_READ]}
    >
      <div className="flex h-full flex-col overflow-hidden">
        <ReportsTable
          reportsTable={reportsTable}
          onTabPrefetch={handleTabPrefetch}
        />
        <ExportDialog exportDialog={exportDialog} />
      </div>
    </PermissionGate>
  );
}
