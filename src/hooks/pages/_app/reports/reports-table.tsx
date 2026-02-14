import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  CheckCircleIcon,
  ClockIcon,
  DownloadSimpleIcon,
  FileArrowDownIcon,
  ProhibitIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { api } from '@/api';
import type { ExportEntityType, ExportJobResponse } from '@/api/exports';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { formatDate } from '@/utils/common';

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_TAB_FILTER = 'all';

type ReportsTabFilter = 'all' | ExportEntityType;

interface UseReportsTableOptions {
  onOpenExportDialog: () => void;
}

function formatFileSize(sizeInBytes: number | null): string {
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

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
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
  const { tab } = useSearch({ from: '/_app/reports' });
  const tabFilter: ReportsTabFilter = tab ?? DEFAULT_TAB_FILTER;

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingExportId, setDownloadingExportId] = useState<string | null>(
    null
  );
  const { hasAnyPermission, hasPermission } = usePermissions();

  const sessionQuery = api.auth.hooks.useGetSession();
  const currentUserId = sessionQuery.data?.data?.user?.id ?? null;

  const entityTypeFilter: ExportEntityType | undefined =
    tabFilter === 'all' ? undefined : tabFilter;

  const exportsQuery = api.exports.hooks.useGetExports({
    page,
    limit: pageSize,
    entityType: entityTypeFilter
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
    PERMISSIONS.PAYMENTS_READ,
    PERMISSIONS.INVOICES_READ
  ]);

  const canReadEntityType = useCallback(
    (entityType: ExportJobResponse['entityType']) => {
      return entityType === 'payments'
        ? hasPermission(PERMISSIONS.PAYMENTS_READ)
        : hasPermission(PERMISSIONS.INVOICES_READ);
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
      cell: (info) =>
        info.getValue<string | null>() ?? t('reports.values.allBranches')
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
      cell: (info) => info.getValue<string | null>() ?? '-'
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
      cell: (info) => (
        <span dir="ltr">{formatFileSize(info.getValue<number | null>())}</span>
      )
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
      { label: t('reports.tabs.payments'), value: 'payments' },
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
    searchPlaceholder: t('reports.labels.searchPlaceholder')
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

                return [
                  ...(canDownload
                    ? [
                        {
                          key: 'download',
                          label: t('reports.actions.download'),
                          icon: DownloadSimpleIcon,
                          disabled: isDownloading,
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
        downloadingExportId,
        handleCancelExport,
        handleDownloadExport,
        t
      ]
    );

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/reports',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: ReportsTabFilter) => {
    setPage(1);
    navigate({
      to: '/reports',
      search: (prev) => ({ ...prev, tab: value })
    });
  };

  const searchFields: (keyof ExportJobResponse)[] = [
    'entityType',
    'format',
    'status',
    'createdByName',
    'branchName'
  ];

  const rawData = exportsQuery.data?.data ?? [];

  const filteredData = useMemo(() => {
    if (!searchQuery) return rawData;
    const lowerQuery = searchQuery.toLowerCase();
    return rawData.filter((row) =>
      searchFields.some((field) => {
        const value = row[field];
        if (value == null) return false;
        return String(value).toLowerCase().includes(lowerQuery);
      })
    );
  }, [rawData, searchQuery]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);

  const filterFields: FilterFieldDefinition[] = [
    {
      id: 'entityType',
      label: t('reports.columns.entityType'),
      type: 'enum',
      options: [
        { label: t('reports.entityType.payments'), value: 'payments' },
        { label: t('reports.entityType.invoices'), value: 'invoices' }
      ]
    },
    {
      id: 'format',
      label: t('reports.columns.format'),
      type: 'enum',
      options: [
        { label: 'CSV', value: 'csv' },
        { label: 'XLSX', value: 'xlsx' }
      ]
    },
    {
      id: 'status',
      label: t('reports.columns.status'),
      type: 'enum',
      options: [
        { label: t('reports.status.pending'), value: 'pending' },
        { label: t('reports.status.processing'), value: 'processing' },
        { label: t('reports.status.completed'), value: 'completed' },
        { label: t('reports.status.failed'), value: 'failed' },
        { label: t('reports.status.cancelled'), value: 'cancelled' }
      ]
    },
    {
      id: 'branchName',
      label: t('reports.columns.branch'),
      type: 'string'
    },
    {
      id: 'createdByName',
      label: t('reports.columns.createdBy'),
      type: 'string'
    }
  ];

  return {
    columns,
    data: filteredData,
    tabs,
    action,
    rowActions,
    labels,
    filterFields,
    isLoading: exportsQuery.isLoading,
    isFetching: exportsQuery.isFetching,
    tabFilter,
    handleTabFilterChange,
    onSearchChange: handleSearchChange,
    serverPagination: {
      page,
      pageSize,
      total: exportsQuery.data?.meta?.total,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      }
    }
  };
}
