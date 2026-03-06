import { useTranslation } from 'react-i18next';
import { UploadIllustration } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-illustration';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';

interface AttachmentEmptyStateProps {
  onUploadClick: () => void;
  canUpload: boolean;
  isStorageFull: boolean;
  storageMessage?: string;
}

export function AttachmentEmptyState(props: AttachmentEmptyStateProps) {
  const { t } = useTranslation();
  const isDisabled = !props.canUpload || props.isStorageFull;
  const disabledReason = !props.canUpload
    ? t('errors.permissionDenied')
    : (props.storageMessage ?? null);
  const emptyStateContent = (
    <>
      <div className="relative">
        <div className="absolute -inset-4 bg-primary/5 rounded-full blur-xl" />
        <UploadIllustration className="relative size-24" />
      </div>
      <h3 className="text-lg font-semibold text-text-primary mb-1">
        {t('patientDetail.attachments.emptyTitle')}
      </h3>
      <p className="text-sm text-text-secondary text-center max-w-sm">
        {t('patientDetail.attachments.dragDropHint')}
      </p>
    </>
  );

  if (isDisabled) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div className="flex flex-1 flex-col items-center justify-center py-12 px-4 cursor-not-allowed opacity-60">
              {emptyStateContent}
            </div>
          }
        />
        <TooltipContent variant="error" className="max-w-xs">
          {disabledReason}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={props.onUploadClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          props.onUploadClick();
        }
      }}
      className="flex flex-1 flex-col items-center justify-center py-12 px-4 cursor-pointer rounded-lg transition-colors hover:bg-muted/50"
    >
      {emptyStateContent}
    </div>
  );
}
