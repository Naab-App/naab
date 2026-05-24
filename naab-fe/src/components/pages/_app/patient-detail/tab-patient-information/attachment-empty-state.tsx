import { UploadIllustration } from './upload-illustration';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useAttachmentEmptyState } from '@/hooks/pages/_app/patient-detail/tab-patient-information/attachment-empty-state';

interface AttachmentEmptyStateProps {
  onUploadClick: () => void;
  canUpload: boolean;
  isStorageFull: boolean;
  storageMessage?: string;
}

export function AttachmentEmptyState(props: AttachmentEmptyStateProps) {
  const emptyState = useAttachmentEmptyState(props);
  const content = (
    <div className="flex flex-col items-center gap-3">
      <UploadIllustration />
      <h3 className="text-lg font-semibold text-text-primary">
        {emptyState.emptyTitle}
      </h3>
      <p className="max-w-sm text-center text-sm text-text-secondary">
        {emptyState.dragDropHint}
      </p>
    </div>
  );

  if (emptyState.isDisabled) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div className={emptyState.shellClassName}>{content}</div>
          }
        />
        <TooltipContent variant="error" className="max-w-xs">
          {emptyState.disabledReason}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      className={emptyState.shellClassName}
      onClick={emptyState.handleActivate}
    >
      {content}
    </Button>
  );
}
