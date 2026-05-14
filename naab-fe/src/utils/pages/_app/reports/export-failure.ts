import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import {
  type ExportFailureReasonJob,
  getExportFailureReason
} from '@/utils/pages/_app/reports/export-failure-reason';

const EXPORT_FAILURE_TOAST_ID_PREFIX = 'export-failure-';

const shownExportFailureToastIds = new Set<string>();

interface ExportFailureJob extends ExportFailureReasonJob {
  id?: string;
}

interface ExportFailureToastOptions {
  id?: number | string;
  duration?: number;
  suppressDuplicate?: boolean;
  useDefaultLayer?: boolean;
}

export { getExportFailureReason };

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

  const toastLayer = options?.useDefaultLayer ? toast.defaultLayer : toast;

  toastLayer.error(t('reports.exportDialog.states.failed.title'), {
    id:
      options?.id ??
      (exportJobId
        ? `${EXPORT_FAILURE_TOAST_ID_PREFIX}${exportJobId}`
        : undefined),
    duration: options?.duration ?? 4000,
    description: getExportFailureReason(exportJob, t)
  });
}
