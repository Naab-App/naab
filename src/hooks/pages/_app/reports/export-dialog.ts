import { useEffect, useMemo, useState } from 'react';
import {
  downloadExportFile,
  waitForExportJobCompletion
} from '@/lib/convex/client-functions';
import type {
  CreateExportJobRequest,
  ExportDuration,
  ExportEntityType,
  ExportFileFormat,
  ExportJobResponse
} from '@/lib/convex/data/reports';
import { hooks as reportsHooks } from '@/lib/convex/data/reports';
import {
  FileTextIcon,
  FileXlsIcon,
  ReceiptIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CardSelectOption } from '@/components/common/card-select/card-select';
import { useDefaultBranchScope } from '@/hooks/common/default-branch';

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
  preloadBranches?: boolean;
}

const ALL_BRANCHES_VALUE = '__all_branches__';

const DURATION_OPTIONS: ExportDuration[] = [
  'last_day',
  'last_week',
  'last_month',
  'last_year',
  'all_time'
];
const EMPTY_EXPORT_ERROR_MESSAGE =
  'No records match the selected export filters.';

function isEmptyExportFailure(exportJob: ExportJobResponse): boolean {
  return (
    exportJob.status === 'failed' &&
    exportJob.errorMessage === EMPTY_EXPORT_ERROR_MESSAGE
  );
}

export function useExportDialog(params?: UseExportDialogParams) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [entityType, setEntityType] = useState<ExportEntityType>(
    params?.defaultEntityType ?? 'expenses'
  );
  const [format, setFormat] = useState<ExportFileFormat>('csv');
  const [duration, setDuration] = useState<ExportDuration>('all_time');
  const [branchId, setBranchId] = useState(ALL_BRANCHES_VALUE);
  const [hasUserSelectedBranch, setHasUserSelectedBranch] = useState(false);

  const branchesQuery = reportsHooks.useGetReportBranches({
    enabled: isOpen || (params?.preloadBranches ?? true)
  });
  const branches = branchesQuery.data ?? [];
  const defaultBranchScope = useDefaultBranchScope(
    branches,
    ALL_BRANCHES_VALUE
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
    setHasUserSelectedBranch(false);
    setBranchId(defaultBranchScope);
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

  useEffect(() => {
    if (
      !isOpen ||
      hasUserSelectedBranch ||
      branchId !== ALL_BRANCHES_VALUE ||
      defaultBranchScope === ALL_BRANCHES_VALUE
    ) {
      return;
    }

    setBranchId(defaultBranchScope);
  }, [branchId, defaultBranchScope, hasUserSelectedBranch, isOpen]);

  const createExportJob = reportsHooks.useCreateExportJob();

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const payload: CreateExportJobRequest = {
      entityType,
      format,
      duration,
      ...(branchId !== ALL_BRANCHES_VALUE ? { branchId } : {})
    };
    setIsSubmitting(true);
    setIsOpen(false);
    const toastId = toast.loading(
      t('reports.exportDialog.states.pending.title'),
      {
        duration: Number.POSITIVE_INFINITY
      }
    );

    try {
      const exportJob = await createExportJob.mutateAsync(payload);
      const finalJob = await waitForExportJobCompletion(exportJob.id);

      if (finalJob.status === 'completed') {
        toast.success(t('reports.exportDialog.states.finished.title'), {
          id: toastId,
          duration: 8000,
          action: {
            label: t('common.download'),
            onClick: () => {
              void downloadExportFile(finalJob.id)
                .then((file) =>
                  triggerBrowserDownload(file.blob, file.fileName)
                )
                .catch(() => toast.error(t('reports.toast.downloadFailed')));
            }
          }
        });

        return;
      }

      if (finalJob.status === 'cancelled') {
        toast.error(t('reports.exportDialog.states.cancelled.title'), {
          id: toastId,
          duration: 4000,
          description: t('reports.exportDialog.states.cancelled.description')
        });

        return;
      }

      toast.error(t('reports.exportDialog.states.failed.title'), {
        id: toastId,
        duration: 4000,
        description: isEmptyExportFailure(finalJob)
          ? t('reports.exportDialog.states.failed.emptyDescription')
          : t('reports.exportDialog.states.failed.description')
      });
    } catch {
      toast.error(t('reports.exportDialog.submitFailed'), {
        id: toastId,
        duration: 4000
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDurationChange = (value: string) => {
    setDuration(value as ExportDuration);
  };

  const handleBranchChange = (value: string) => {
    setHasUserSelectedBranch(true);
    setBranchId(value);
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
    setBranchId: handleBranchChange,
    branchesQuery,
    entityTypeOptions,
    formatOptions,
    durationOptions: DURATION_OPTIONS,
    allBranchesValue: ALL_BRANCHES_VALUE,
    hideEntityTypeSelector,
    isSubmitting,
    handleSubmit
  };
}
