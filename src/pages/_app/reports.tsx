import { api } from '@/api';
import { PageLayout } from '@/components/common/page-layout';
import { PermissionGate } from '@/components/common/permission-gate';
import {
  ExportDialog,
  ReportsTable
} from '@/components/pages/_app/reports';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports';
import { useReportsTable } from '@/hooks/pages/_app/reports/reports-table';
import { queryClient } from '@/integrations/tanstack-query/root-provider';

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
        entityType,
      })
    );
  };

  return (
    <PageLayout>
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
    </PageLayout>
  );
}
