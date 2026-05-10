import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { downloadExportFile } from '@/lib/convex/client-functions';
import {
  type ExportEntityType,
  type ExportJobResponse,
  hooks as reportsHooks
} from '@/lib/convex/data/reports';
import {
  CheckCircleIcon,
  ClockIcon,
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
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { createReportsRowActions } from '@/hooks/pages/_app/reports/reports-row-actions';
import { formatDate } from '@/utils/common/date-format';
import { formatLocalizedFileSize } from '@/utils/common/file-size';
import {
  getExportFailureReason,
  showExportFailureToast
} from '@/utils/pages/_app/reports/export-failure';

export const DEFAULT_TAB_FILTER = 'all' as const;

export type ReportsTabFilter = 'all' | ExportEntityType;

export interface ReportsTablePropsHook {
  onOpenExportDialog: () => void;
  exportJobs: ExportJobResponse[];
  isQueryLoading: boolean;
  tabFilter: ReportsTabFilter;
  onTabFilterChange: (value: ReportsTabFilter) => void;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  currentUserId: string | null;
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

export function useReportsTable(props: ReportsTablePropsHook) {
  const { t, i18n } = useTranslation();
  const tabFilter = props.tabFilter;
  const currentUserId = props.currentUserId;
  const { isSingleBranchMode } = useSingleBranchMode();

  const [downloadingExportId, setDownloadingExportId] = useState<string | null>(
    null
  );
  const [downloadSuccessExportId, setDownloadSuccessExportId] = useState<
    string | null
  >(null);
  const downloadSuccessTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const exportJobStatusRef = useRef<Map<string, ExportJobResponse['status']>>(
    new Map()
  );
  const hasSeenExportJobsRef = useRef(false);
  const [cancellingExportId, setCancellingExportId] = useState<string | null>(
    null
  );
  const cancelExportJob = reportsHooks.useCancelExportJob();

  useEffect(() => {
    return () => {
      if (downloadSuccessTimeoutRef.current) {
        clearTimeout(downloadSuccessTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const trackedStatuses = exportJobStatusRef.current;
    const visibleExportJobIds = new Set<string>();

    props.exportJobs.forEach((exportJob) => {
      visibleExportJobIds.add(exportJob.id);
      const previousStatus = trackedStatuses.get(exportJob.id);

      if (
        hasSeenExportJobsRef.current &&
        currentUserId !== null &&
        exportJob.createdByUserId === currentUserId &&
        previousStatus !== undefined &&
        previousStatus !== 'failed' &&
        exportJob.status === 'failed'
      ) {
        showExportFailureToast(exportJob, t);
      }

      trackedStatuses.set(exportJob.id, exportJob.status);
    });

    for (const exportJobId of trackedStatuses.keys()) {
      if (!visibleExportJobIds.has(exportJobId)) {
        trackedStatuses.delete(exportJobId);
      }
    }
    hasSeenExportJobsRef.current = true;
  }, [currentUserId, props.exportJobs, t]);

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
        await cancelExportJob.mutateAsync({ exportJobId: exportJob.id });
        toast.success(t('reports.toast.cancelSuccess'));
      } catch {
        toast.error(t('reports.toast.cancelFailed'));
      } finally {
        setCancellingExportId((current) =>
          current === exportJob.id ? null : current
        );
      }
    },
    [cancelExportJob, t]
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
    ...(!isSingleBranchMode
      ? [
          {
            accessorKey: 'branchName',
            header: t('reports.columns.branch'),
            meta: { align: 'center' },
            cell: (info) => (
              <TruncateText className="text-text-primary">
                {info.getValue<string | null>() ??
                  t('reports.values.allBranches')}
              </TruncateText>
            )
          } satisfies ColumnDef<ExportJobResponse>
        ]
      : []),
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
        const badge = (
          <Badge
            variant={variant}
            icon={icon}
            className={status === 'failed' ? 'cursor-help' : undefined}
          >
            {t(`reports.status.${status}`)}
          </Badge>
        );

        if (status !== 'failed') {
          return badge;
        }

        return (
          <Tooltip>
            <TooltipTrigger render={badge} />
            <TooltipContent variant="error" className="max-w-72">
              {getExportFailureReason(t)}
            </TooltipContent>
          </Tooltip>
        );
      }
    },
    {
      accessorKey: 'fileSizeBytes',
      header: t('reports.columns.fileSize'),
      size: 96,
      meta: { align: 'center' },
      cell: (info) =>
        formatLocalizedFileSize(info.getValue<number | null>(), t, {
          emptyValue: '-',
          trimTrailingZeros: false
        })
    }
  ];

  const actionsColumn: ColumnDef<ExportJobResponse> = {
    id: 'actions',
    header: '',
    meta: { align: 'center', actionsWidth: 108 }
  };

  const columns: ColumnDef<ExportJobResponse>[] = [
    ...baseColumns,
    actionsColumn
  ];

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
            currentUserId,
            downloadingExportId,
            downloadSuccessExportId,
            cancellingExportId,
            onDownload: (row) => {
              void handleDownloadExport(row);
            },
            onCancel: (row) => {
              void handleCancelExport(row);
            },
            t
          })
      }),
      [
        cancellingExportId,
        currentUserId,
        downloadSuccessExportId,
        downloadingExportId,
        handleCancelExport,
        handleDownloadExport,
        t
      ]
    );

  const isReportsTableFetching =
    props.isQueryLoading || cancellingExportId !== null;

  return {
    columns,
    data: props.exportJobs,
    tabs,
    action,
    rowActions,
    labels,
    advancedFilters: props.advancedFilters,
    onSearchChange: props.onSearchChange,
    isLoading: props.isQueryLoading,
    isFetching: isReportsTableFetching,
    tabFilter,
    handleTabFilterChange: props.onTabFilterChange
  };
}
