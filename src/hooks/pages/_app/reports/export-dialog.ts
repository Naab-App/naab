import { useMemo, useState } from 'react';
import { api } from '@/api';
import type {
  CreateExportJobRequest,
  ExportDuration,
  ExportEntityType,
  ExportFileFormat,
  ExportJobResponse
} from '@/api/exports/types';
import {
  FileTextIcon,
  FileXlsIcon,
  ReceiptIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CardSelectOption } from '@/components/common/card-select/card-select';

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

export type UseExportDialogHook = ReturnType<typeof useExportDialog>;

interface UseExportDialogParams {
  defaultEntityType?: ExportEntityType;
  hideEntityTypeSelector?: boolean;
}

const ALL_BRANCHES_VALUE = '__all_branches__';

const DURATION_OPTIONS: ExportDuration[] = [
  'last_day',
  'last_week',
  'last_month',
  'last_year',
  'all_time'
];
const EXPORT_STATUS_POLL_INTERVAL_MS = 3000;
const EXPORT_STATUS_MAX_WAIT_MS = 10 * 60 * 1000;

const TERMINAL_EXPORT_STATUSES = new Set<ExportJobResponse['status']>([
  'completed',
  'failed',
  'cancelled'
]);

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function waitForExportCompletion(
  queryClient: QueryClient,
  exportId: string
): Promise<ExportJobResponse> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < EXPORT_STATUS_MAX_WAIT_MS) {
    const exportJob = await queryClient.fetchQuery({
      ...api.exports.queryOptions.detail(exportId),
      staleTime: 0
    });
    if (TERMINAL_EXPORT_STATUSES.has(exportJob.status)) {
      return exportJob;
    }

    await wait(EXPORT_STATUS_POLL_INTERVAL_MS);
  }

  throw new Error('Timed out while waiting for export completion.');
}

export function useExportDialog(params?: UseExportDialogParams) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [entityType, setEntityType] = useState<ExportEntityType>(
    params?.defaultEntityType ?? 'expenses'
  );
  const [format, setFormat] = useState<ExportFileFormat>('csv');
  const [duration, setDuration] = useState<ExportDuration>('all_time');
  const [branchId, setBranchId] = useState(ALL_BRANCHES_VALUE);

  const branchesQuery = api.branches.hooks.useGetBranches(
    { page: 1, limit: 100 },
    { enabled: isOpen }
  );

  const entityTypeOptions = useMemo<CardSelectOption<ExportEntityType>[]>(
    () => [
      {
        value: 'expenses',
        label: t('reports.entityType.expenses'),
        icon: WalletIcon
      },
      {
        value: 'invoices',
        label: t('reports.entityType.invoices'),
        icon: ReceiptIcon
      }
    ],
    [t]
  );

  const formatOptions = useMemo<CardSelectOption<ExportFileFormat>[]>(
    () => [
      {
        value: 'csv',
        label: t('reports.format.csv'),
        icon: FileTextIcon
      },
      {
        value: 'xlsx',
        label: t('reports.format.xlsx'),
        icon: FileXlsIcon
      }
    ],
    [t]
  );

  const hideEntityTypeSelector = params?.hideEntityTypeSelector ?? false;

  const resetForm = () => {
    setEntityType(params?.defaultEntityType ?? 'expenses');
    setFormat('csv');
    setDuration('all_time');
    setBranchId(ALL_BRANCHES_VALUE);
  };

  const openDialog = () => {
    resetForm();
    setIsOpen(true);
  };

  const closeDialog = (open?: boolean) => {
    if (open === false || open === undefined) {
      setIsOpen(false);
    }
  };

  const createExportMutation = api.exports.hooks.useCreateExport();

  const handleSubmit = () => {
    const payload: CreateExportJobRequest = {
      entityType,
      format,
      duration,
      ...(branchId !== ALL_BRANCHES_VALUE ? { branchId } : {})
    };
    setIsOpen(false);
    const toastId = toast.loading(
      t('reports.exportDialog.states.pending.title'),
      {
        duration: Number.POSITIVE_INFINITY
      }
    );

    createExportMutation.mutate(payload, {
      onSuccess: (exportJob) => {
        void waitForExportCompletion(queryClient, exportJob.id)
          .then((finalJob) => {
            if (finalJob.status === 'completed') {
              toast.success(t('reports.exportDialog.states.finished.title'), {
                id: toastId,
                duration: 8000,
                action: {
                  label: t('common.download'),
                  onClick: () => {
                    api.exports.functions
                      .downloadExport(finalJob.id)
                      .then((file) =>
                        triggerBrowserDownload(file.blob, file.fileName)
                      )
                      .catch(() =>
                        toast.error(t('reports.toast.downloadFailed'))
                      );
                  }
                }
              });

              return;
            }

            if (finalJob.status === 'cancelled') {
              toast.error(t('reports.exportDialog.states.cancelled.title'), {
                id: toastId,
                duration: 4000,
                description: t(
                  'reports.exportDialog.states.cancelled.description'
                )
              });

              return;
            }

            toast.error(t('reports.exportDialog.states.failed.title'), {
              id: toastId,
              duration: 4000,
              description: t('reports.exportDialog.states.failed.description')
            });
          })
          .catch(() => {
            toast.error(t('reports.exportDialog.states.failed.title'), {
              id: toastId,
              duration: 4000,
              description: t('reports.exportDialog.states.failed.description')
            });
          });
      },
      onError: () => {
        toast.error(t('reports.exportDialog.submitFailed'), {
          id: toastId,
          duration: 4000
        });
      }
    });
  };

  const handleDurationChange = (value: string) => {
    setDuration(value as ExportDuration);
  };

  return {
    isOpen,
    openDialog,
    closeDialog,
    entityType,
    setEntityType,
    format,
    setFormat,
    duration,
    handleDurationChange,
    branchId,
    setBranchId,
    branchesQuery,
    entityTypeOptions,
    formatOptions,
    durationOptions: DURATION_OPTIONS,
    allBranchesValue: ALL_BRANCHES_VALUE,
    hideEntityTypeSelector,
    handleSubmit
  };
}
