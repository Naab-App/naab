import { TrashIcon } from '@phosphor-icons/react';
import { CachedImage } from '@/components/common/cached-image';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import type {
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { useAttachmentCard } from '@/hooks/pages/_app/patient-detail/tab-patient-information/attachment-card';
import { cn } from '@/utils/common/cn';

interface AttachmentCardProps {
  attachment: PatientAttachment;
  patientAttachments: PatientAttachmentsHook;
  language: string;
  onAttachmentClick: (
    attachment: PatientAttachment,
    event: { shiftKey: boolean }
  ) => void;
  canDelete: boolean;
  isSelected: boolean;
}

export function AttachmentCard(props: AttachmentCardProps) {
  const attachmentCard = useAttachmentCard(props);

  return (
    <div
      className={attachmentCard.rootClassName}
      onClick={attachmentCard.handleRootClick}
    >
      {attachmentCard.isImage ? (
        <div className="size-14 shrink-0 overflow-hidden rounded-full bg-background-muted border border-border-dark">
          <CachedImage
            src={attachmentCard.previewImageSrc}
            alt={attachmentCard.attachmentName}
            className="aspect-square size-full min-w-0 min-h-0 object-cover"
          />
        </div>
      ) : (
        <div
          className={cn(
            'size-14 rounded-lg flex items-center justify-center ring-1 shrink-0',
            attachmentCard.appearance.iconClassName
          )}
        >
          {attachmentCard.appearance.icon}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden">
        <TruncateText
          as="p"
          className="w-fit min-w-0 max-w-fit text-sm font-medium text-text-primary"
        >
          {attachmentCard.attachmentName}
        </TruncateText>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={cn(
              'text-[10px] py-0 h-5',
              attachmentCard.appearance.badgeClassName
            )}
          >
            {attachmentCard.typeLabel}
          </Badge>
          <span className="text-xs text-text-tertiary">
            {attachmentCard.fileSize}
          </span>
          <span className="text-xs text-text-tertiary hidden sm:inline">
            {attachmentCard.formattedDate}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 opacity-100 2xl:opacity-0 2xl:pointer-events-none 2xl:group-hover:opacity-100 2xl:group-hover:pointer-events-auto transition-opacity">
        {attachmentCard.canDelete ? (
          <IconButton
            variant="emptyDestructive"
            size="equal"
            icon={TrashIcon}
            iconProps={{ className: 'size-4.5' }}
            tooltip={attachmentCard.deleteTooltip}
            tooltipContentProps={{ side: 'top' }}
            className="size-9 p-0"
            onClick={attachmentCard.handleDeleteClick}
          />
        ) : null}
      </div>
    </div>
  );
}
