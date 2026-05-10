import { useEffect, useMemo, useRef, useState } from 'react';
import {
  downloadExportFile,
  waitForExportJobCompletion
} from '@/lib/convex/client-functions';
import type {
  CreateExportJobRequest,
  ExportDuration,
  ExportEntityType,
  ExportFileFormat
} from '@/lib/convex/data/reports';
import { hooks as reportsHooks } from '@/lib/convex/data/reports';
import {
  CoinsIcon,
  FileTextIcon,
  FileXlsIcon,
  ReceiptIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CardSelectOption } from '@/components/common/card-select/card-select';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  getSingleBranchModeBranch,
  useDefaultBranchScope
} from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import { showExportFailureToast } from '@/utils/pages/_app/reports/export-failure';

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

export function useExportDialog(params?: UseExportDialogParams) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const canCreateReports =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.REPORTS_CREATE);
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [entityType, setEntityType] = useState<ExportEntityType>(
    params?.defaultEntityType ?? 'expenses'
  );
  const [format, setFormat] = useState<ExportFileFormat>('csv');
  const [duration, setDuration] = useState<ExportDuration>('all_time');
  const [branchId, setBranchId] = useState(ALL_BRANCHES_VALUE);
  const [hasUserSelectedBranch, setHasUserSelectedBranch] = useState(false);
  const permissionCloseToastShownRef = useRef(false);

  const branchesQuery = reportsHooks.useGetReportBranches({
    enabled: isOpen || (params?.preloadBranches ?? true)
  });
  const branches = branchesQuery.data ?? [];
  const singleBranchModeBranch = getSingleBranchModeBranch(branches);
  const isSingleBranchMode = !!singleBranchModeBranch;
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
      },
      {
        value: 'payments',
        label: t('reports.entityType.payments'),
        icon: CoinsIcon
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
    if (permissions.isPermissionsReady && !canCreateReports) {
      toast.error(t('reports.exportDialog.permissionLostToast'));

      return;
    }

    resetForm();
    setIsOpen(true);
  };

  const closeDialog = (open?: boolean) => {
    if (open === false || open === undefined) {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    if (!permissions.isPermissionsReady) {
      return;
    }
    if (canCreateReports) {
      permissionCloseToastShownRef.current = false;

      return;
    }

    setIsOpen(false);
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('reports.exportDialog.permissionLostToast'));
    }
  }, [canCreateReports, isOpen, permissions.isPermissionsReady, t]);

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
    if (!canCreateReports) {
      setIsOpen(false);
      toast.error(t('reports.exportDialog.permissionLostToast'));

      return;
    }

    const resolvedBranchId = isSingleBranchMode
      ? singleBranchModeBranch?.id
      : branchId;
    const payload: CreateExportJobRequest = {
      entityType,
      format,
      duration,
      ...(resolvedBranchId && resolvedBranchId !== ALL_BRANCHES_VALUE
        ? { branchId: resolvedBranchId }
        : {})
    };
    setIsSubmitting(true);
    setIsOpen(false);
    const toastId = toast.defaultLayer.loading(
      t('reports.exportDialog.states.pending.title'),
      {
        duration: Number.POSITIVE_INFINITY
      }
    );

    try {
      const exportJob = await createExportJob.mutateAsync(payload);
      const finalJob = await waitForExportJobCompletion(exportJob.id);

      if (finalJob.status === 'completed') {
        toast.defaultLayer.success(
          t('reports.exportDialog.states.finished.title'),
          {
            id: toastId,
            duration: 8000,
            action: {
              label: t('common.download'),
              onClick: () => {
                void downloadExportFile(finalJob.id)
                  .then((file) =>
                    triggerBrowserDownload(file.blob, file.fileName)
                  )
                  .catch(() =>
                    toast.defaultLayer.error(t('reports.toast.downloadFailed'))
                  );
              }
            }
          }
        );

        return;
      }

      if (finalJob.status === 'cancelled') {
        toast.defaultLayer.error(
          t('reports.exportDialog.states.cancelled.title'),
          {
            id: toastId,
            duration: 4000,
            description: t('reports.exportDialog.states.cancelled.description')
          }
        );

        return;
      }

      toast.defaultLayer.dismiss(toastId);
      showExportFailureToast(finalJob, t, {
        duration: 4000,
        suppressDuplicate: false,
        useDefaultLayer: true
      });
    } catch {
      toast.defaultLayer.error(t('reports.exportDialog.submitFailed'), {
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
    isSingleBranchMode,
    entityTypeOptions,
    formatOptions,
    durationOptions: DURATION_OPTIONS,
    allBranchesValue: ALL_BRANCHES_VALUE,
    hideEntityTypeSelector,
    isSubmitting,
    handleSubmit
  };
}
