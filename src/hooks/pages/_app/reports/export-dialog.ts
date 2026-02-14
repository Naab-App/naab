import { useMemo, useState } from 'react';
import { api } from '@/api';
import type {
  CreateExportJobRequest,
  ExportDuration,
  ExportEntityType,
  ExportFileFormat
} from '@/api/exports/types';
import { loadingToast } from '@/lib/loading-toast';
import {
  CoinsIcon,
  FileTextIcon,
  FileXlsIcon,
  ReceiptIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { CardSelectOption } from '@/components/common/card-select/card-select';

export type UseExportDialogHook = ReturnType<typeof useExportDialog>;

interface UseExportDialogParams {
  defaultEntityType?: ExportEntityType;
}

const ALL_BRANCHES_VALUE = '__all_branches__';

const DURATION_OPTIONS: ExportDuration[] = [
  'last_day',
  'last_week',
  'last_month',
  'last_year',
  'all_time'
];

export function useExportDialog(params?: UseExportDialogParams) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [entityType, setEntityType] = useState<ExportEntityType>(
    params?.defaultEntityType ?? 'payments'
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
        value: 'payments',
        label: t('reports.entityType.payments'),
        icon: CoinsIcon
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

  const resetForm = () => {
    setEntityType(params?.defaultEntityType ?? 'payments');
    setFormat('csv');
    setDuration('all_time');
    setBranchId(ALL_BRANCHES_VALUE);
  };

  const openDialog = () => setIsOpen(true);

  const closeDialog = (open?: boolean) => {
    if (open === false || open === undefined) {
      setIsOpen(false);
      resetForm();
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
    resetForm();
    const toastId = loadingToast.show(t('reports.exportDialog.submitLoading'));
    createExportMutation.mutate(payload, {
      onSuccess: () => {
        loadingToast.success(toastId, t('reports.exportDialog.submitSuccess'));
      },
      onError: () => {
        loadingToast.error(toastId, t('reports.exportDialog.submitFailed'));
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
    isSubmitting: createExportMutation.isPending,
    handleSubmit
  };
}
