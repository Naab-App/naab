import { useMemo } from 'react';
import type { ExportJobResponse } from '@/lib/convex/data/reports';
import {
  EXPORT_JOB_ENTITY_TYPES,
  EXPORT_JOB_FORMATS,
  EXPORT_JOB_STATUSES
} from '@naab/shared/clinical';
import {
  CheckCircleIcon,
  ClockIcon,
  ProhibitIcon,
  XCircleIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { useSingleBranchMode } from '@/hooks/common/default-branch';
import { formatDate } from '@/utils/common/date-format';
import { formatLocalizedFileSize } from '@/utils/common/file-size';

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
