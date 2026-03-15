import { useCallback } from 'react';
import { api } from '@/api';
import type { ExportEntityType } from '@/api/exports/types';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { getRouteApi, useNavigate, useSearch } from '@tanstack/react-router';
import { PermissionGate } from '@/components/common/permission-gate';
import { ExportDialog } from '@/components/dialogts/pages/_app/reports/export-dialog';
import { ReportsTable } from '@/components/pages/_app/reports/reports-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useExportDialog } from '@/hooks/pages/_app/reports/export-dialog';
import { useReportsTable } from '@/hooks/pages/_app/reports/reports-table';

const routeApi = getRouteApi('/_app/reports');

export function ReportsPage() {
  const loaderData = routeApi.useLoaderData();
  const navigate = useNavigate();
  const { tab, filters, highlightId } = useSearch({ from: '/_app/reports' });
  const exportDialog = useExportDialog();

  const reportsTable = useReportsTable({
    onOpenExportDialog: exportDialog.openDialog
  });

  const handleTabPrefetch = useCallback(async (value: string) => {
    const params =
      value === 'all' ? undefined : { entityType: value as ExportEntityType };
    await queryClient.ensureQueryData(api.exports.queryOptions.list(params));
  }, []);

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/reports',
      search: {
        tab,
        filters,
        highlightId: undefined
      },
      replace: true
    });
  }, [filters, navigate, tab]);

  return (
    <PermissionGate
      anyOf={[
        PERMISSIONS.PAYMENTS_READ,
        PERMISSIONS.INVOICES_READ,
        PERMISSIONS.EXPENSES_READ
      ]}
    >
      <div className="flex h-full flex-col overflow-hidden">
        <ReportsTable
          reportsTable={reportsTable}
          highlightedRowId={highlightId}
          onHighlightHandled={handleHighlightHandled}
          onTabPrefetch={handleTabPrefetch}
          showInitialSkeleton={loaderData.showInitialSkeleton}
        />
        <ExportDialog exportDialog={exportDialog} />
      </div>
    </PermissionGate>
  );
}
