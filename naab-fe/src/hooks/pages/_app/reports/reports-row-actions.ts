import type {
  DataTableInlineButtonVariant,
  DataTableRowAction
} from '@/@types/common/data-table';
import type { ExportJobResponse } from '@/lib/convex/data/reports';
import { DownloadSimpleIcon } from '@phosphor-icons/react';
import { COPY_CONTROL_TRANSITION_CLASSNAME } from '@/constants/common/copy-control';

interface CreateReportsRowActionsParams {
  exportJob: ExportJobResponse;
  downloadingExportId: string | null;
  downloadSuccessExportId: string | null;
  onDownload: (exportJob: ExportJobResponse) => void;
  t: (key: string) => string;
}

export function createReportsRowActions(
  params: CreateReportsRowActionsParams
): DataTableRowAction<ExportJobResponse>[] {
  const canDownload = params.exportJob.status === 'completed';
  const isDownloading = params.downloadingExportId === params.exportJob.id;
  const downloadInlineVariant: DataTableInlineButtonVariant | undefined =
    params.downloadSuccessExportId === params.exportJob.id
      ? 'success'
      : undefined;

  return [
    ...(canDownload
      ? [
          {
            key: 'download',
            label: params.t('reports.actions.download'),
            icon: DownloadSimpleIcon,
            disabled: isDownloading,
            inlineButtonVariant: downloadInlineVariant,
            inlineButtonClassName:
              downloadInlineVariant === 'success'
                ? COPY_CONTROL_TRANSITION_CLASSNAME
                : undefined,
            onClick: (exportJob: ExportJobResponse) => {
              params.onDownload(exportJob);
            }
          }
        ]
      : [])
  ];
}
