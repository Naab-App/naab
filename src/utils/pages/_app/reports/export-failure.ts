import type { ExportJobResponse } from '@/lib/convex/data/reports';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';

const EMPTY_EXPORT_ERROR_MESSAGE =
  'No records match the selected export filters.';
const EXPORT_FAILURE_TOAST_ID_PREFIX = 'export-failure-';

const shownExportFailureToastIds = new Set<string>();

type ExportFailureJob = Pick<ExportJobResponse, 'errorMessage'> &
  Partial<Pick<ExportJobResponse, 'id'>>;

interface ExportFailureToastOptions {
  id?: number | string;
  duration?: number;
  suppressDuplicate?: boolean;
}

export function getExportFailureReason(
  exportJob: Pick<ExportJobResponse, 'errorMessage'>,
  t: TFunction
): string {
  const errorMessage = exportJob.errorMessage?.trim();

  if (!errorMessage) {
    return t('reports.exportDialog.states.failed.description');
  }

  if (errorMessage === EMPTY_EXPORT_ERROR_MESSAGE) {
    return t('reports.exportDialog.states.failed.emptyDescription');
  }

  return errorMessage;
}

export function showExportFailureToast(
  exportJob: ExportFailureJob,
  t: TFunction,
  options?: ExportFailureToastOptions
): void {
  const exportJobId = exportJob.id;
  if (
    options?.suppressDuplicate !== false &&
    exportJobId &&
    shownExportFailureToastIds.has(exportJobId)
  ) {
    return;
  }

  if (exportJobId) {
    shownExportFailureToastIds.add(exportJobId);
  }

  toast.error(t('reports.exportDialog.states.failed.title'), {
    id:
      options?.id ??
      (exportJobId
        ? `${EXPORT_FAILURE_TOAST_ID_PREFIX}${exportJobId}`
        : undefined),
    duration: options?.duration ?? 4000,
    description: getExportFailureReason(exportJob, t)
  });
}
