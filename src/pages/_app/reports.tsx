import { ExportDialog } from '@/components/dialogts/pages/_app/reports/export-dialog';
import { ReportsTable } from '@/components/pages/_app/reports/reports-table';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useReportsPage } from '@/hooks/pages/_app/reports/reports-page';

export function ReportsPage() {
  const exportDialog = useExportDialog();
  const reportsPage = useReportsPage({
    onOpenExportDialog: exportDialog.openDialog
  });

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <ReportsTable
        reportsTable={reportsPage.reportsTable}
        highlightedRowId={reportsPage.highlightedRowId}
        onHighlightHandled={reportsPage.onHighlightHandled}
        onTabPrefetch={reportsPage.onTabPrefetch}
      />
      <ExportDialog exportDialog={exportDialog} />
    </div>
  );
}
