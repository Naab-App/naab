import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { downloadExportFile } from '@/lib/convex/client-functions';
import type {
  ExportEntityType,
  ExportJobResponse
} from '@/lib/convex/data/reports';
import { getErrorMessage } from '@/lib/errors';
import {
  EXPORT_JOB_ENTITY_TYPES,
  EXPORT_JOB_FORMATS,
  EXPORT_JOB_STATUSES
} from '@naab/shared/clinical';
import {
  CheckCircleIcon,
  ClockIcon,
  FileArrowDownIcon,
  ProhibitIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { COPY_FEEDBACK_MS } from '@/constants/common/copy-control';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { createReportsRowActions } from '@/hooks/pages/_app/reports/reports-row-actions';
import { formatDate } from '@/utils/common/date-format';
import { formatLocalizedFileSize } from '@/utils/common/file-size';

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

export function useReportsColumns() {
  const { t, i18n } = useTranslation();
  const { isSingleBranchMode } = useSingleBranchMode();

  return useMemo<ColumnDef<ExportJobResponse>[]>(() => {
    const baseColumns: ColumnDef<ExportJobResponse>[] = [
      {
        accessorKey: 'createdAt',
        header: t('reports.columns.createdAt'),
        meta: { align: 'center', filterable: false },
        cell: (info) => formatDate(i18n.language, info.getValue<string>())
      },
      {
        accessorKey: 'entityType',
        header: t('reports.columns.entityType'),
        meta: {
          align: 'center',
          filterType: 'enum',
          filterLabel: t('reports.columns.entityType'),
          filterOptions: EXPORT_JOB_ENTITY_TYPES.map((value) => ({
            label: t(`reports.entityType.${value}`),
            value
          }))
        },
        cell: (info) => t(`reports.entityType.${info.getValue<string>()}`)
      },
      {
        accessorKey: 'format',
        header: t('reports.columns.format'),
        meta: {
          align: 'center',
          filterType: 'enum',
          filterLabel: t('reports.columns.format'),
          filterOptions: EXPORT_JOB_FORMATS.map((value) => ({
            label: t(`reports.format.${value}`),
            value
          }))
        },
        cell: (info) => t(`reports.format.${info.getValue<string>()}`)
      },
      ...(!isSingleBranchMode
        ? [
            {
              accessorKey: 'branchName',
              header: t('reports.columns.branch'),
              meta: { align: 'center', filterable: false },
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
        meta: { align: 'center', filterable: false },
        cell: (info) => t(`reports.duration.${info.getValue<string>()}`)
      },
      {
        accessorKey: 'createdByName',
        header: t('reports.columns.createdBy'),
        meta: {
          align: 'center',
          filterType: 'string',
          filterLabel: t('reports.columns.createdBy')
        },
        cell: (info) => (
          <TruncateText className="text-text-primary">
            {info.getValue<string | null>() ?? '-'}
          </TruncateText>
        )
      },
      {
        accessorKey: 'status',
        header: t('reports.columns.status'),
        meta: {
          align: 'center',
          filterType: 'enum',
          filterLabel: t('reports.columns.status'),
          filterOptions: EXPORT_JOB_STATUSES.map((value) => ({
            label: t(`reports.status.${value}`),
            value
          }))
        },
        cell: (info) => {
          const status = info.getValue<ExportJobResponse['status']>();
          const icon =
            status === 'completed' ? (
              <CheckCircleIcon weight="bold" />
            ) : status === 'failed' ? (
              <XCircleIcon weight="bold" />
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
        size: 96,
        meta: { align: 'center', filterable: false },
        cell: (info) =>
          formatLocalizedFileSize(info.getValue<number | null>(), t, {
            emptyValue: '-',
            trimTrailingZeros: false
          })
      }
    ];

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: { align: 'center', actionsWidth: 108 }
      } as ColumnDef<ExportJobResponse>
    ];
  }, [i18n.language, isSingleBranchMode, t]);
}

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

  const reportsColumns = useReportsColumns();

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

  const isReportsTableFetching = props.isQueryLoading;

  return {
    columns: reportsColumns,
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
