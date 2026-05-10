import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { ReportsTable } from '@/components/pages/_app/reports/reports-table';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useReportsPage } from '@/hooks/pages/_app/reports/reports-page';

const loadExportDialogModule = () =>
  import('@/components/dialogts/common/export-dialog/export-dialog');

const LazyExportDialog = lazy(() =>
  loadExportDialogModule().then((module) => ({
    default: module.ExportDialog
  }))
);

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
      />
      <DeferredLazyRender
        isOpen={exportDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadExportDialogModule}
        warmMountAfterIdle
      >
        <LazyExportDialog exportDialog={exportDialog} />
      </DeferredLazyRender>
    </div>
  );
}
