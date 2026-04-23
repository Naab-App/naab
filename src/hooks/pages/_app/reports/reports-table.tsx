import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableInlineButtonVariant,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { ExportEntityType, ExportJobResponse } from '@/@types/pages/_app/reports';
import {
  CheckCircleIcon,
  ClockIcon,
  DownloadSimpleIcon,
  FileArrowDownIcon,
  ProhibitIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import {
  COPY_CONTROL_TRANSITION_CLASSNAME,
  COPY_FEEDBACK_MS
} from '@/constants/common/copy-control';
import {
  downloadConvexExportFile,
  useCancelConvexExportJob
} from '@/hooks/common/convex-reports';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/advanced-filters';
import { formatDate } from '@/utils/common/date-format';

export const DEFAULT_TAB_FILTER = 'all' as const;

export type ReportsTabFilter = 'all' | ExportEntityType;

export interface UseReportsTableOptions {
  onOpenExportDialog: () => void;
  exportJobs: ExportJobResponse[];
  isQueryLoading: boolean;
  tabFilter: ReportsTabFilter;
  onTabFilterChange: (value: ReportsTabFilter) => void;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  currentUserId: string | null;
}

function formatFileSize(
  sizeInBytes: number | null,
  t: (key: string) => string
): string {
  if (sizeInBytes === null || sizeInBytes <= 0) {
    return '-';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = sizeInBytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${t(`common.fileSize.${units[unitIndex]}`)}`;
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export type ReportsTableHook = ReturnType<typeof useReportsTable>;

export function useReportsTable(options: UseReportsTableOptions) {
  const { t, i18n } = useTranslation();
  const tabFilter = options.tabFilter;
  const currentUserId = options.currentUserId;

  const [downloadingExportId, setDownloadingExportId] = useState<string | null>(
    null
  );
  const [downloadSuccessExportId, setDownloadSuccessExportId] = useState<
    string | null
  >(null);
  const downloadSuccessTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const [cancellingExportId, setCancellingExportId] = useState<string | null>(
    null
  );
  const cancelConvexExportJob = useCancelConvexExportJob();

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
        const file = await downloadConvexExportFile(exportJob.id);
        triggerBrowserDownload(file.blob, file.fileName);
        setDownloadSuccessExportId(exportJob.id);
        if (downloadSuccessTimeoutRef.current) {
          clearTimeout(downloadSuccessTimeoutRef.current);
        }
        downloadSuccessTimeoutRef.current = setTimeout(() => {
          setDownloadSuccessExportId(null);
        }, COPY_FEEDBACK_MS);
      } catch {
        toast.error(t('reports.toast.downloadFailed'));
      } finally {
        setDownloadingExportId(null);
      }
    },
    [t]
  );

  const handleCancelExport = useCallback(
    async (exportJob: ExportJobResponse) => {
      setCancellingExportId(exportJob.id);

      try {
        await cancelConvexExportJob({ exportJobId: exportJob.id });
        toast.success(t('reports.toast.cancelSuccess'));
      } catch {
        toast.error(t('reports.toast.cancelFailed'));
      } finally {
        setCancellingExportId((current) =>
          current === exportJob.id ? null : current
        );
      }
    },
    [cancelConvexExportJob, t]
  );

  const baseColumns: ColumnDef<ExportJobResponse>[] = [
    {
      accessorKey: 'createdAt',
      header: t('reports.columns.createdAt'),
      meta: { align: 'center' },
      cell: (info) => formatDate(i18n.language, info.getValue<string>())
    },
    {
      accessorKey: 'entityType',
      header: t('reports.columns.entityType'),
      meta: { align: 'center' },
      cell: (info) => t(`reports.entityType.${info.getValue<string>()}`)
    },
    {
      accessorKey: 'format',
      header: t('reports.columns.format'),
      meta: { align: 'center' },
      cell: (info) => t(`reports.format.${info.getValue<string>()}`)
    },
    {
      accessorKey: 'branchName',
      header: t('reports.columns.branch'),
      meta: { align: 'center' },
      cell: (info) => (
        <TruncateText className="text-text-primary">
          {info.getValue<string | null>() ?? t('reports.values.allBranches')}
        </TruncateText>
      )
    },
    {
      accessorKey: 'duration',
      header: t('reports.columns.duration'),
      meta: { align: 'center' },
      cell: (info) => t(`reports.duration.${info.getValue<string>()}`)
    },
    {
      accessorKey: 'createdByName',
      header: t('reports.columns.createdBy'),
      meta: { align: 'center' },
      cell: (info) => (
        <TruncateText className="text-text-primary">
          {info.getValue<string | null>() ?? '-'}
        </TruncateText>
      )
    },
    {
      accessorKey: 'status',
      header: t('reports.columns.status'),
      meta: { align: 'center' },
      cell: (info) => {
        const status = info.getValue<ExportJobResponse['status']>();
        const icon =
          status === 'completed' ? (
            <CheckCircleIcon weight="bold" />
          ) : status === 'failed' ? (
            <WarningCircleIcon weight="bold" />
          ) : status === 'cancelled' ? (
            <ProhibitIcon weight="bold" />
          ) : (
            <ClockIcon weight="bold" />
          );
        const variant =
          status === 'completed'
            ? 'success'
            : status === 'failed'
              ? 'destructive'
              : status === 'cancelled'
                ? 'secondary'
                : 'warning';

        return (
          <Badge variant={variant} icon={icon}>
            {t(`reports.status.${status}`)}
          </Badge>
        );
      }
    },
    {
      accessorKey: 'fileSizeBytes',
      header: t('reports.columns.fileSize'),
      meta: { align: 'center' },
      cell: (info) => formatFileSize(info.getValue<number | null>(), t)
    }
  ];

  const actionsColumn: ColumnDef<ExportJobResponse> = {
    id: 'actions',
    header: '',
    meta: { align: 'center', actionsWidth: 108 }
  };

  const columns: ColumnDef<ExportJobResponse>[] = canReadAnyExports
    ? [...baseColumns, actionsColumn]
    : baseColumns;

  const tabs: DataTableTabsConfig<ExportJobResponse> = {
    field: 'entityType',
    tabs: [
      { label: t('reports.tabs.expenses'), value: 'expenses' },
      { label: t('reports.tabs.invoices'), value: 'invoices' }
    ]
  };

  const action: DataTableAction | null = canReadAnyExports
    ? {
        label: t('reports.actions.export'),
        icon: FileArrowDownIcon,
        onClick: options.onOpenExportDialog
      }
    : null;

  const labels = {
    allTabLabel: t('reports.tabs.all'),
    entriesKey: 'reports.labels.entries',
    documentsKey: 'reports.labels.documents',
    entriesIcon: FileArrowDownIcon,
    previousLabel: t('reports.labels.previous'),
    nextLabel: t('reports.labels.next'),
    emptyTitle: t('reports.labels.emptyTitle'),
    emptyDescription: t('reports.labels.emptyDescription'),
    emptyIcon: FileArrowDownIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.exports')
  };

  const rowActions: DataTableRowActionsConfig<ExportJobResponse> | undefined =
    useMemo(
      () =>
        canReadAnyExports
          ? {
              mode: 'inline',
              inlineStyle: 'icon',
              enableRowContextMenu: true,
              actionsColumnWidth: 108,
              getActions: (exportJob) => {
                const canCancel =
                  exportJob.createdByUserId === currentUserId &&
                  (exportJob.status === 'pending' ||
                    exportJob.status === 'processing') &&
                  canReadEntityType(exportJob.entityType);
                const canDownload =
                  exportJob.status === 'completed' &&
                  canReadEntityType(exportJob.entityType);
                const isDownloading = downloadingExportId === exportJob.id;
                const downloadInlineVariant:
                  | DataTableInlineButtonVariant
                  | undefined =
                  downloadSuccessExportId === exportJob.id
                    ? 'success'
                    : undefined;

                return [
                  ...(canDownload
                    ? [
                        {
                          key: 'download',
                          label: t('reports.actions.download'),
                          icon: DownloadSimpleIcon,
                          disabled: isDownloading,
                          inlineButtonVariant: downloadInlineVariant,
                          inlineButtonClassName:
                            downloadInlineVariant === 'success'
                              ? COPY_CONTROL_TRANSITION_CLASSNAME
                              : undefined,
                          onClick: () => {
                            void handleDownloadExport(exportJob);
                          }
                        }
                      ]
                    : []),
                  ...(canCancel
                    ? [
                        {
                          key: 'cancel',
                          label: t('reports.actions.cancel'),
                          icon: ProhibitIcon,
                          destructive: true,
                          disabled: cancellingExportId !== null,
                          onClick: () => {
                            void handleCancelExport(exportJob);
                          }
                        }
                      ]
                    : [])
                ];
              }
            }
          : undefined,
      [
        canReadAnyExports,
        canReadEntityType,
        cancellingExportId,
        currentUserId,
        downloadSuccessExportId,
        downloadingExportId,
        handleCancelExport,
        handleDownloadExport,
        t
      ]
    );

  const rawData = useMemo(
    () => options.exportJobs,
    [options.exportJobs]
  );
  const isReportsTableFetching =
    options.isQueryLoading || cancellingExportId !== null;

  return {
    columns,
    data: rawData,
    tabs,
    action,
    rowActions,
    labels,
    advancedFilters: options.advancedFilters,
    onSearchChange: options.onSearchChange,
    isLoading: options.isQueryLoading,
    isFetching: isReportsTableFetching,
    tabFilter,
    handleTabFilterChange: options.onTabFilterChange
  };
}
