import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { ColumnDef } from '@tanstack/react-table';
import { downloadExportFile } from '@/lib/convex/client-functions';
import type {
  ExportEntityType,
  ExportJobResponse
} from '@/lib/convex/data/reports';
import { getErrorMessage } from '@/lib/errors';
import { FileArrowDownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { createReportsRowActions } from '@/hooks/pages/_app/reports/reports-row-actions';
import { triggerBrowserDownload } from '@/utils/common/trigger-browser-download';

export const DEFAULT_TAB_FILTER = 'all' as const;

export type ReportsTabFilter = 'all' | ExportEntityType;

interface ReportsTablePropsHook {
  onOpenExportDialog: () => void;
  exportJobs: ExportJobResponse[];
  isQueryLoading: boolean;
  tabFilter: ReportsTabFilter;
  onTabFilterChange: (value: ReportsTabFilter) => void;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  columns: ColumnDef<ExportJobResponse>[];
}

export type ReportsTableHook = ReturnType<typeof useReportsTable>;

export function useReportsTable(props: ReportsTablePropsHook) {
  const { t } = useTranslation();
  const tabFilter = props.tabFilter;

  const [downloadingExportId, setDownloadingExportId] = useState<string | null>(
    null
  );
  const [downloadSuccessExportId, setDownloadSuccessExportId] = useState<
    string | null
  >(null);
  const downloadSuccessTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  useEffect(() => {
    return () => {
      if (downloadSuccessTimeoutRef.current) {
        clearTimeout(downloadSuccessTimeoutRef.current);
      }
    };
  }, []);

  const handleDownloadExport = useCallback(
    async (exportJob: ExportJobResponse) => {
      setDownloadingExportId(exportJob.id);
      try {
        const file = await downloadExportFile(exportJob.id);
        triggerBrowserDownload(file.blob, file.fileName);
        setDownloadSuccessExportId(exportJob.id);
        if (downloadSuccessTimeoutRef.current) {
          clearTimeout(downloadSuccessTimeoutRef.current);
        }
        downloadSuccessTimeoutRef.current = setTimeout(() => {
          setDownloadSuccessExportId(null);
        }, COPY_FEEDBACK_MS);
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setDownloadingExportId(null);
      }
    },
    []
  );

  const tabs: DataTableTabsConfig<ExportJobResponse> = {
    field: 'entityType',
    tabs: [
      { label: t('reports.tabs.expenses'), value: 'expenses' },
      { label: t('reports.tabs.invoices'), value: 'invoices' },
      { label: t('reports.tabs.payments'), value: 'payments' }
    ]
  };

  const action: DataTableAction = {
    label: t('reports.actions.export'),
    icon: FileArrowDownIcon,
    onClick: props.onOpenExportDialog,
    permission: { permission: PERMISSIONS.REPORTS_CREATE }
  };

  const labels = {
    allTabLabel: t('reports.tabs.all'),
    entriesKey: 'reports.labels.entries',
    documentsKey: 'reports.labels.documents',
    entriesIcon: FileArrowDownIcon,
    emptyTitle: t('reports.labels.emptyTitle'),
    emptyDescription: t('reports.labels.emptyDescription'),
    emptyIcon: FileArrowDownIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.exports')
  };

  const rowActions: DataTableRowActionsConfig<ExportJobResponse> | undefined =
    useMemo(
      () => ({
        mode: 'inline',
        inlineStyle: 'icon',
        enableRowContextMenu: true,
        actionsColumnWidth: 108,
        getActions: (exportJob) =>
          createReportsRowActions({
            exportJob,
            downloadingExportId,
            downloadSuccessExportId,
            onDownload: (row) => {
              void handleDownloadExport(row);
            },
            t
          })
      }),
      [downloadSuccessExportId, downloadingExportId, handleDownloadExport, t]
    );

  return {
    columns: props.columns,
    data: props.exportJobs,
    tabs,
    action,
    rowActions,
    labels,
    advancedFilters: props.advancedFilters,
    onSearchChange: props.onSearchChange,
    isLoading: props.isQueryLoading,
    isFetching: props.isQueryLoading,
    tabFilter,
    handleTabFilterChange: props.onTabFilterChange
  };
}
