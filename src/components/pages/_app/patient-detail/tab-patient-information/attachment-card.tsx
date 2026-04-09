import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { getAttachmentAppearance } from './attachment-file-appearance';
import { CachedImage } from '@/components/common/cached-image';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import type {
  AttachmentType,
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { useDialogsStore } from '@/stores/dialogs/store';
import { cn } from '@/utils/common/cn';
import { formatDate } from '@/utils/common/date-format';
import { isPdfFile } from '@/utils/common/pdf-preview';

function isImageType(type: AttachmentType): boolean {
  return type === 'image' || type === 'xray';
}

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
  const { t } = useTranslation();
  const appearance = getAttachmentAppearance({
    type: props.attachment.type,
    contentType: props.attachment.contentType,
    fileName: props.attachment.name
  });
  const isImage = isImageType(props.attachment.type);
  const isPdf = isPdfFile(props.attachment.name, props.attachment.contentType);
  const isPreviewable = isImage || isPdf;
  const thumbnailUrl = props.attachment.thumbnailUrl ?? props.attachment.url;
  const handleActivate = () => {
    if (isPreviewable) {
      props.onAttachmentClick(props.attachment, { shiftKey: false });
    }
  };

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 p-3 rounded-xl border border-border-default bg-background-card hover:bg-background-surface/60 transition-all duration-200',
        isPreviewable && 'cursor-pointer hover:shadow-sm',
        props.isSelected &&
          'ring-2 ring-primary border-primary/40 bg-background-surface/80'
      )}
      onClick={(event) => {
        if (event.shiftKey && isImage) {
          props.onAttachmentClick(props.attachment, { shiftKey: true });
          return;
        }
        handleActivate();
      }}
      role={isPreviewable ? 'button' : undefined}
      tabIndex={isPreviewable ? 0 : undefined}
      onKeyDown={(event) => {
        if (!isPreviewable || (event.key !== 'Enter' && event.key !== ' ')) {
          return;
        }
        if (useDialogsStore.getState().getTopSubmitHandler() !== undefined) {
          return;
        }
        if (event.target !== event.currentTarget) {
          return;
        }
        event.preventDefault();
        if (event.shiftKey && isImage) {
          props.onAttachmentClick(props.attachment, { shiftKey: true });
          return;
        }
        handleActivate();
      }}
    >
      {isImage ? (
        <div className="size-14 shrink-0 overflow-hidden rounded-full bg-background-muted border border-border-dark">
          <CachedImage
            src={thumbnailUrl}
            alt={props.attachment.name}
            className="aspect-square size-full min-w-0 min-h-0 object-cover transition-transform duration-200 group-hover:scale-105"
            loading="lazy"
          />
        </div>
      ) : (
        <div
          className={cn(
            'size-14 rounded-lg flex items-center justify-center ring-1 shrink-0',
            appearance.iconClassName
          )}
        >
          {appearance.icon}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden">
        <TruncateText
          as="p"
          className="w-full min-w-0 max-w-full text-sm font-medium text-text-primary"
        >
          {props.attachment.name}
        </TruncateText>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={cn('text-[10px] py-0 h-5', appearance.badgeClassName)}
          >
            {props.patientAttachments.typeLabels[props.attachment.type]}
          </Badge>
          <span className="text-xs text-text-tertiary">
            {props.patientAttachments.formatFileSize(props.attachment.size)}
          </span>
          <span className="text-xs text-text-tertiary hidden sm:inline">
            {formatDate(props.language, props.attachment.uploadedAt)}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1 opacity-100 2xl:opacity-0 2xl:pointer-events-none 2xl:group-hover:opacity-100 2xl:group-hover:pointer-events-auto transition-opacity">
        {props.canDelete && (
          <IconButton
            variant="emptyDestructive"
            size="sm"
            icon={TrashIcon}
            iconProps={{ className: 'size-4' }}
            tooltip={t('common.delete')}
            tooltipContentProps={{ side: 'top' }}
            className="size-8 p-0"
            onClick={(event) => {
              event.stopPropagation();
              props.patientAttachments.requestDelete(props.attachment);
            }}
          />
        )}
      </div>
    </div>
  );
}
