import type { TFunction } from 'i18next';

const EXPORT_FAILURE_REASON_KEYS: Record<string, string> = {
  'Export access is no longer available.':
    'reports.exportDialog.states.failed.reasons.accessUnavailable',
  'Export requester is no longer a clinic member.':
    'reports.exportDialog.states.failed.reasons.requesterNotMember',
  'Export job was not found.':
    'reports.exportDialog.states.failed.reasons.jobNotFound',
  'Export generation failed.':
    'reports.exportDialog.states.failed.reasons.generationFailed',
  'No records match the selected export filters.':
    'reports.exportDialog.states.failed.reasons.emptyDataset'
};

export interface ExportFailureReasonJob {
  errorMessage?: string | null;
}

export function getExportFailureReason(
  exportJob: ExportFailureReasonJob,
  t: TFunction
): string {
  const message = exportJob.errorMessage?.trim();

  if (message) {
    const translationKey = EXPORT_FAILURE_REASON_KEYS[message];

    return translationKey ? t(translationKey) : message;
  }

  return t('reports.exportDialog.states.failed.emptyDescription');
}
