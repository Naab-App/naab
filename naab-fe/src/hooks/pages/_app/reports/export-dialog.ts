import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExportJobCompletionTimeoutError,
  waitForExportJobCompletion
} from '@/lib/convex/client-functions';
import type {
  ExportDuration,
  ExportEntityType,
  ExportFileFormat
} from '@/lib/convex/data/reports';
import {
  hooks as reportsHooks,
  syncExportJobToCache
} from '@/lib/convex/data/reports';
import { EXPORT_JOB_DURATIONS } from '@naab/shared/clinical';
import {
  CoinsIcon,
  FileTextIcon,
  FileXlsIcon,
  ReceiptIcon,
  WalletIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CardSelectOption } from '@/components/common/card-select';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  getSingleBranchModeBranch,
  useDefaultBranchScope
} from '@/hooks/common/default-branch';
import { usePermissions } from '@/hooks/common/permissions';
import {
  buildCreateExportJobPayload,
  isExportDuration,
  presentExportJobOutcomeToast
} from '@/hooks/pages/_app/reports/export-dialog.helpers';

export type UseExportDialogHook = ReturnType<typeof useExportDialog>;

interface UseExportDialogParams {
  defaultEntityType?: ExportEntityType;
}

const ALL_BRANCHES_VALUE = '__all_branches__';

export function useExportDialog(params?: UseExportDialogParams) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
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

  const branchesQuery = reportsHooks.useGetReportBranches({ enabled: isOpen });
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

  const notifyPermissionLost = useCallback(() => {
    toast.error(t('reports.exportDialog.permissionLostToast'));
  }, [t]);

  const resetForm = useCallback(() => {
    setEntityType(params?.defaultEntityType ?? 'expenses');
    setFormat('csv');
    setDuration('all_time');
    setHasUserSelectedBranch(false);
    setBranchId(defaultBranchScope);
  }, [defaultBranchScope, params?.defaultEntityType]);

  const closeDialog = useCallback((open?: boolean) => {
    if (open === false || open === undefined) {
      setIsOpen(false);
    }
  }, []);

  const openDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canCreateReports) {
      notifyPermissionLost();

      return;
    }

    resetForm();
    setIsOpen(true);
  }, [
    canCreateReports,
    notifyPermissionLost,
    permissions.isPermissionsReady,
    resetForm
  ]);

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

    closeDialog();
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      notifyPermissionLost();
    }
  }, [
    canCreateReports,
    closeDialog,
    isOpen,
    notifyPermissionLost,
    permissions.isPermissionsReady
  ]);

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

  const handleSubmit = useCallback(async () => {
    if (isSubmitting) {
      return;
    }
    if (!canCreateReports) {
      closeDialog();
      notifyPermissionLost();

      return;
    }

    const payload = buildCreateExportJobPayload({
      entityType,
      format,
      duration,
      branchId,
      allBranchesValue: ALL_BRANCHES_VALUE,
      isSingleBranchMode,
      singleBranchId: singleBranchModeBranch?.id
    });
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
      syncExportJobToCache(queryClient, finalJob);

      if (presentExportJobOutcomeToast(finalJob, toastId, t)) {
        return;
      }

      toast.defaultLayer.dismiss(toastId);
    } catch (error) {
      const message =
        error instanceof ExportJobCompletionTimeoutError
          ? t('reports.exportDialog.timeout')
          : t('reports.exportDialog.submitFailed');
      toast.defaultLayer.error(message, {
        id: toastId,
        duration: 4000
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [
    canCreateReports,
    closeDialog,
    createExportJob,
    duration,
    entityType,
    format,
    branchId,
    isSingleBranchMode,
    isSubmitting,
    notifyPermissionLost,
    queryClient,
    singleBranchModeBranch?.id,
    t
  ]);

  const handleDurationChange = useCallback((value: string) => {
    if (isExportDuration(value)) {
      setDuration(value);
    }
  }, []);

  const handleBranchChange = useCallback((value: string) => {
    setHasUserSelectedBranch(true);
    setBranchId(value);
  }, []);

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
    durationOptions: EXPORT_JOB_DURATIONS,
    allBranchesValue: ALL_BRANCHES_VALUE,
    isSubmitting,
    handleSubmit
  };
}
