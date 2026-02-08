import { PageLayout } from '@/components/common/page-layout';
import { PermissionGate } from '@/components/common/permission-gate';
import {
  ExportDialog,
  ReportsTable
} from '@/components/pages/_app/reports';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports';
import { useReportsTable } from '@/hooks/pages/_app/reports/reports-table';

export function ReportsPage() {
  const exportDialog = useExportDialog();

  const reportsTable = useReportsTable({
    onOpenExportDialog: exportDialog.openDialog
  });

  return (
    <PageLayout>
      <PermissionGate
        anyOf={[PERMISSIONS.PAYMENTS_READ, PERMISSIONS.INVOICES_READ]}
      >
        <div className="flex h-full flex-col overflow-hidden">
          <ReportsTable reportsTable={reportsTable} />
          <ExportDialog exportDialog={exportDialog} />
        </div>
      </PermissionGate>
    </PageLayout>
  );
}
