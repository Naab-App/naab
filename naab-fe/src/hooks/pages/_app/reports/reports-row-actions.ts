import type {
  DataTableInlineButtonVariant,
  DataTableRowAction
} from '@/@types/common/data-table';
import type { ExportJobResponse } from '@/lib/convex/data/reports';
import { DownloadSimpleIcon } from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';

interface CreateReportsRowActionsParams {
  exportJob: ExportJobResponse;
  downloadingExportId: string | null;
  downloadSuccessExportId: string | null;
  onDownload: (exportJob: ExportJobResponse) => void;
  t: TFunction;
}

export function createReportsRowActions(
  params: CreateReportsRowActionsParams
): DataTableRowAction<ExportJobResponse>[] {
  if (params.exportJob.status !== 'completed') {
    return [];
  }

  const exportJobId = params.exportJob.id;
  const isDownloading = params.downloadingExportId === exportJobId;
  const isDownloadSuccess = params.downloadSuccessExportId === exportJobId;
  const downloadInlineVariant: DataTableInlineButtonVariant | undefined =
    isDownloadSuccess ? 'success' : undefined;

  return [
    {
      key: 'download',
      label: params.t('reports.actions.download'),
      icon: DownloadSimpleIcon,
      disabled: isDownloading,
      inlineButtonVariant: downloadInlineVariant,
      inlineButtonClassName: isDownloadSuccess
        ? COPY_CONTROL_TRANSITION_CLASSNAME
        : undefined,
      onClick: params.onDownload
    }
  ];
}
