import { downloadExportFile } from '@/lib/convex/client-functions';
import type {
  CreateExportJobRequest,
  ExportDuration,
  ExportEntityType,
  ExportFileFormat,
  ExportJobResponse
} from '@/lib/convex/data/reports';
import { getErrorMessage } from '@/lib/errors';
import { EXPORT_JOB_DURATIONS } from '@naab/shared/clinical';
import type { TFunction } from 'i18next';
import { toast } from 'sonner';
import { triggerBrowserDownload } from '@/utils/common/trigger-browser-download';

export function isExportDuration(value: string): value is ExportDuration {
  return (EXPORT_JOB_DURATIONS as readonly string[]).includes(value);
}

export function buildCreateExportJobPayload(params: {
  entityType: ExportEntityType;
  format: ExportFileFormat;
  duration: ExportDuration;
  branchId: string;
  allBranchesValue: string;
  isSingleBranchMode: boolean;
  singleBranchId?: string;
}): CreateExportJobRequest {
  const resolvedBranchId = params.isSingleBranchMode
    ? params.singleBranchId
    : params.branchId;

  return {
    entityType: params.entityType,
    format: params.format,
    duration: params.duration,
    ...(resolvedBranchId && resolvedBranchId !== params.allBranchesValue
      ? { branchId: resolvedBranchId }
      : {})
  };
}

export function presentExportJobOutcomeToast(
  finalJob: ExportJobResponse,
  toastId: string | number,
  t: TFunction
): boolean {
  if (finalJob.status === 'completed') {
    toast.defaultLayer.success(t('reports.exportDialog.states.finished.title'), {
      id: toastId,
      duration: 8000,
      action: {
        label: t('common.download'),
        onClick: () => {
          void downloadExportFile(finalJob.id)
            .then((file) => triggerBrowserDownload(file.blob, file.fileName))
            .catch((error) => toast.defaultLayer.error(getErrorMessage(error)));
        }
      }
    });

    return true;
  }

  if (finalJob.status === 'failed') {
    toast.defaultLayer.error(t('reports.exportDialog.states.failed.title'), {
      id: toastId,
      duration: 4000,
      description:
        finalJob.errorMessage ??
        t('reports.exportDialog.states.failed.description')
    });

    return true;
  }

  if (finalJob.status === 'cancelled') {
    toast.defaultLayer.info(t('reports.exportDialog.states.cancelled.title'), {
      id: toastId,
      duration: 4000,
      description: t('reports.exportDialog.states.cancelled.description')
    });

    return true;
  }

  return false;
}
