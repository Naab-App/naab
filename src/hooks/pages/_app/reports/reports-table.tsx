import { useState } from 'react';

import {
  CheckCircleIcon,
  ClockIcon,
  DotsThreeVerticalIcon,
  DownloadSimpleIcon,
  FileArrowDownIcon,
  ProhibitIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import type { DataTableAction } from '@/@types/common/data-table';
import { api } from '@/api';
import type { ExportJobResponse } from '@/api/exports';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { formatDate } from '@/utils/common';

const DEFAULT_PAGE_SIZE = 10;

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [downloadingExportId, setDownloadingExportId] = useState<string | null>(
    null
  );
  const { hasAnyPermission, hasPermission } = usePermissions();

  const sessionQuery = api.auth.hooks.useGetSession();
  const currentUserId = sessionQuery.data?.data?.user?.id ?? null;

  const exportsQuery = api.exports.hooks.useGetExports({
    page,
    limit: pageSize,
  });

  const cancelMutation = api.exports.hooks.useCancelExport({
    onSuccess: () => {
      toast.success(t('reports.toast.cancelSuccess'));
    },
    onError: () => {
      toast.error(t('reports.toast.cancelFailed'));
    },
  });

  const canReadAnyExports = hasAnyPermission([
    PERMISSIONS.PAYMENTS_READ,
    PERMISSIONS.INVOICES_READ,
  ]);

  const canReadEntityType = (entityType: ExportJobResponse['entityType']) => {
    return entityType === 'payments'
      ? hasPermission(PERMISSIONS.PAYMENTS_READ)
      : hasPermission(PERMISSIONS.INVOICES_READ);
  };

  const handleDownloadExport = async (
    exportJob: ExportJobResponse,
    event: React.MouseEvent
  ) => {
    event.stopPropagation();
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
  };

  const handleCancelExport = (
    exportJob: ExportJobResponse,
    event: React.MouseEvent
  ) => {
    event.stopPropagation();
    cancelMutation.mutate(exportJob.id);
  };

  const baseColumns: ColumnDef<ExportJobResponse>[] = [
    {
      accessorKey: 'createdAt',
      header: t('reports.columns.createdAt'),
      cell: (info) => formatDate(i18n.language, info.getValue<string>()),
    },
    {
      accessorKey: 'entityType',
      header: t('reports.columns.entityType'),
      cell: (info) => t(`reports.entityType.${info.getValue<string>()}`),
    },
    {
      accessorKey: 'format',
      header: t('reports.columns.format'),
      cell: (info) => t(`reports.format.${info.getValue<string>()}`),
    },
    {
      accessorKey: 'branchName',
      header: t('reports.columns.branch'),
      cell: (info) =>
        info.getValue<string | null>() ?? t('reports.values.allBranches'),
    },
    {
      accessorKey: 'duration',
      header: t('reports.columns.duration'),
      cell: (info) => t(`reports.duration.${info.getValue<string>()}`),
    },
    {
      accessorKey: 'createdByName',
      header: t('reports.columns.createdBy'),
      cell: (info) => info.getValue<string | null>() ?? '-',
    },
    {
      accessorKey: 'status',
      header: t('reports.columns.status'),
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
      },
    },
    {
      accessorKey: 'rowCount',
      header: t('reports.columns.rows'),
      meta: { align: 'center' },
      cell: (info) => info.getValue<number>(),
    },
    {
      accessorKey: 'fileSizeBytes',
      header: t('reports.columns.fileSize'),
      cell: (info) => (
        <span dir="ltr">{formatFileSize(info.getValue<number | null>())}</span>
      ),
    },
    {
      accessorKey: 'finishedAt',
      header: t('reports.columns.finishedAt'),
      cell: (info) => {
        const value = info.getValue<string | null>();
        return value ? formatDate(i18n.language, value) : '-';
      },
    },
  ];

  const actionsColumn: ColumnDef<ExportJobResponse> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' },
    cell: (info) => {
      const exportJob = info.row.original;
      const canCancel =
        exportJob.createdByUserId === currentUserId &&
        (exportJob.status === 'pending' || exportJob.status === 'processing') &&
        canReadEntityType(exportJob.entityType);
      const canDownload =
        exportJob.status === 'completed' &&
        canReadEntityType(exportJob.entityType);
      const isDownloading = downloadingExportId === exportJob.id;

      if (!canCancel && !canDownload) {
        return null;
      }

      return (
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-9"
                aria-label={t('common.menu')}
              />
            }
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-48">
            {canDownload ? (
              <MenuItem
                className="cursor-pointer"
                disabled={isDownloading}
                onClick={(event) =>
                  void handleDownloadExport(exportJob, event as React.MouseEvent)
                }
              >
                <DownloadSimpleIcon className="size-4" />
                {t('reports.actions.download')}
              </MenuItem>
            ) : null}
            {canCancel ? (
              <MenuItem
                className="cursor-pointer"
                variant="destructive"
                disabled={cancelMutation.isPending}
                onClick={(event) =>
                  handleCancelExport(exportJob, event as React.MouseEvent)
                }
              >
                <ProhibitIcon className="size-4" />
                {t('reports.actions.cancel')}
              </MenuItem>
            ) : null}
          </MenuPopup>
        </Menu>
      );
    },
  };

  const columns: ColumnDef<ExportJobResponse>[] = canReadAnyExports
    ? [...baseColumns, actionsColumn]
    : baseColumns;

  const action: DataTableAction | null = canReadAnyExports
    ? {
        label: t('reports.actions.export'),
        icon: FileArrowDownIcon,
        onClick: options.onOpenExportDialog,
      }
    : null;

  const labels = {
    entriesKey: 'reports.labels.entries',
    documentsKey: 'reports.labels.documents',
    entriesIcon: FileArrowDownIcon,
    previousLabel: t('reports.labels.previous'),
    nextLabel: t('reports.labels.next'),
    emptyTitle: t('reports.labels.emptyTitle'),
    emptyDescription: t('reports.labels.emptyDescription'),
    emptyIcon: FileArrowDownIcon,
    searchPlaceholder: t('reports.labels.searchPlaceholder'),
  };

  return {
    columns,
    data: exportsQuery.data?.data ?? [],
    action,
    labels,
    isLoading: exportsQuery.isLoading,
    isFetching: exportsQuery.isFetching,
    searchFields: [
      'entityType',
      'format',
      'status',
      'createdByName',
      'branchName',
    ] as (keyof ExportJobResponse)[],
    serverPagination: {
      page,
      pageSize,
      total: exportsQuery.data?.meta?.total,
      onPageChange: setPage,
      onPageSizeChange: (size: number) => {
        setPageSize(size);
        setPage(1);
      },
    },
  };
}
