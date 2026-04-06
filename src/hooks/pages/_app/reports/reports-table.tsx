import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableInlineButtonVariant,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type {
  ExportEntityType,
  ExportJobListResponse,
  ExportJobResponse,
  GetExportJobsQueryParams
} from '@/api/exports/types';
import {
  CheckCircleIcon,
  ClockIcon,
  DownloadSimpleIcon,
  FileArrowDownIcon,
  ProhibitIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { keepPreviousData } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import {
  COPY_CONTROL_TRANSITION_CLASSNAME,
  COPY_FEEDBACK_MS
} from '@/constants/common/copy-control';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useReportFilterFields } from '@/hooks/pages/_app/reports/filter-fields';
import { useSSEStore } from '@/stores/sse';
import { formatDate } from '@/utils/common/date-format';

const DEFAULT_TAB_FILTER = 'all';
const ACTIVE_EXPORTS_POLL_INTERVAL_MS = 3000;

type ReportsTabFilter = 'all' | ExportEntityType;

interface UseReportsTableOptions {
  onOpenExportDialog: () => void;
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
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_app/reports' });
  const tabFilter: ReportsTabFilter = tab ?? DEFAULT_TAB_FILTER;

  const [downloadingExportId, setDownloadingExportId] = useState<string | null>(
    null
  );
  const [downloadSuccessExportId, setDownloadSuccessExportId] = useState<
    string | null
  >(null);
  const downloadSuccessTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const [search, setSearch] = useState('');
  const { hasAnyPermission, hasPermission } = usePermissions();
  const reportFilterFields = useReportFilterFields();
  const sseConnectionStatus = useSSEStore((state) => state.connectionStatus);
  const isRealtimeConnected = sseConnectionStatus === 'connected';

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/reports',
        to: '/reports',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  useEffect(() => {
    return () => {
      if (downloadSuccessTimeoutRef.current) {
        clearTimeout(downloadSuccessTimeoutRef.current);
      }
    };
  }, []);

  const serverFilters = useServerAdvancedFilters({
    fields: reportFilterFields,
    feature: 'reports',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const sessionQuery = api.auth.hooks.useGetSession();
  const currentUserId = sessionQuery.data?.data?.user?.id ?? null;

  const exportsQueryParams = useMemo(() => {
    const params: GetExportJobsQueryParams = {};
    if (tabFilter !== 'all') {
      params.entityType = tabFilter as ExportEntityType;
    }
    if (search) {
      params.search = search;
    }
    if (serverFilters.serializedFilter) {
      params.filter = serverFilters.serializedFilter;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  }, [tabFilter, search, serverFilters.serializedFilter]);

  const exportsQuery = api.exports.hooks.useGetExports(exportsQueryParams, {
    placeholderData: keepPreviousData,
    refetchInterval: (query) => {
      if (isRealtimeConnected) {
        return false;
      }

      const data = query.state.data as ExportJobListResponse | undefined;
      const hasActiveExports = data?.data?.some(
        (job) => job.status === 'pending' || job.status === 'processing'
      );

      return hasActiveExports ? ACTIVE_EXPORTS_POLL_INTERVAL_MS : false;
    }
  });

  const cancelMutation = api.exports.hooks.useCancelExport({
    onSuccess: () => {
      toast.success(t('reports.toast.cancelSuccess'));
    },
    onError: () => {
      toast.error(t('reports.toast.cancelFailed'));
    }
  });

  const canReadAnyExports = hasAnyPermission([
    PERMISSIONS.EXPENSES_READ,
    PERMISSIONS.INVOICES_READ
  ]);

  const canReadEntityType = useCallback(
    (entityType: ExportJobResponse['entityType']) => {
      if (entityType === 'expenses') {
        return hasPermission(PERMISSIONS.EXPENSES_READ);
      }
      if (entityType === 'invoices') {
        return hasPermission(PERMISSIONS.INVOICES_READ);
      }

      return hasPermission(PERMISSIONS.PAYMENTS_READ);
    },
    [hasPermission]
  );

  const handleDownloadExport = useCallback(
    async (exportJob: ExportJobResponse) => {
      if (!canReadEntityType(exportJob.entityType)) {
        return;
      }

      setDownloadingExportId(exportJob.id);
      try {
        const file = await api.exports.functions.downloadExport(exportJob.id);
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
    [canReadEntityType, t]
  );

  const handleCancelExport = useCallback(
    (exportJob: ExportJobResponse) => {
      cancelMutation.mutate(exportJob.id);
    },
    [cancelMutation]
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
                          disabled: cancelMutation.isPending,
                          onClick: () => handleCancelExport(exportJob)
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
        cancelMutation.isPending,
        currentUserId,
        downloadSuccessExportId,
        downloadingExportId,
        handleCancelExport,
        handleDownloadExport,
        t
      ]
    );

  const handleTabFilterChange = (value: ReportsTabFilter) => {
    navigate({
      to: '/reports',
      search: (prev) => ({
        ...prev,
        tab: value === DEFAULT_TAB_FILTER ? undefined : value
      })
    });
  };

  const rawData = useMemo(
    () => exportsQuery.data?.data ?? [],
    [exportsQuery.data?.data]
  );
  const isReportsTableFetching =
    exportsQuery.isFetching || cancelMutation.isPending;

  return {
    columns,
    data: rawData,
    tabs,
    action,
    rowActions,
    labels,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    isLoading: exportsQuery.isLoading,
    isFetching: isReportsTableFetching,
    tabFilter,
    handleTabFilterChange
  };
}
