import { useCallback } from 'react';
import type { ExportEntityType } from '@/@types/pages/_app/reports';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { ExportDialog } from '@/components/dialogts/pages/_app/reports/export-dialog';
import { ReportsTable } from '@/components/pages/_app/reports/reports-table';
import { prefetchConvexExportJobs } from '@/hooks/common/convex-reports';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useReportsTable } from '@/hooks/pages/_app/reports/reports-table';

export function ReportsPage() {
  const navigate = useNavigate();
  const { tab, filters, highlightId } = useSearch({ from: '/_app/reports' });
  const exportDialog = useExportDialog();
  const reportsTable = useReportsTable({
    onOpenExportDialog: exportDialog.openDialog
  });
  const handleTabPrefetch = useCallback(async (value: string) => {
    const params =
      value === 'all' ? undefined : { entityType: value as ExportEntityType };
    await prefetchConvexExportJobs(params);
  }, []);
  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/reports',
      search: { tab, filters, highlightId: undefined },
      replace: true
    });
  }, [filters, navigate, tab]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {' '}
      <ReportsTable
        reportsTable={reportsTable}
        highlightedRowId={highlightId}
        onHighlightHandled={handleHighlightHandled}
        onTabPrefetch={handleTabPrefetch}
      />{' '}
      <ExportDialog exportDialog={exportDialog} />{' '}
    </div>
  );
}
