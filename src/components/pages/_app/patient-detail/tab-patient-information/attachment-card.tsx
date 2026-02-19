import { DownloadSimpleIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { getAttachmentAppearance } from './attachment-file-appearance';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import type {
  AttachmentType,
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { cn } from '@/utils/common/cn';
import { formatDate } from '@/utils/common/date-format';

function isImageType(type: AttachmentType): boolean {
  return type === 'image' || type === 'xray';
}

interface AttachmentCardProps {
  attachment: PatientAttachment;
  patientAttachments: PatientAttachmentsHook;
  language: string;
  onImageClick: (attachment: PatientAttachment) => void;
  canDelete: boolean;
}

export function AttachmentCard(props: AttachmentCardProps) {
  const { t } = useTranslation();
  const appearance = getAttachmentAppearance({
    type: props.attachment.type,
    contentType: props.attachment.contentType,
    fileName: props.attachment.name
  });
  const isImage = isImageType(props.attachment.type);
  const thumbnailUrl = props.attachment.thumbnailUrl ?? props.attachment.url;
  const handleClick = () => {
    if (isImage) {
      props.onImageClick(props.attachment);
    }
  };

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 p-3 rounded-xl border border-border-default bg-background-card hover:bg-background-surface/60 transition-all duration-200',
        isImage && 'cursor-pointer hover:shadow-sm'
      )}
      onMouseDown={handleClick}
      role={isImage ? 'button' : undefined}
      tabIndex={isImage ? 0 : undefined}
      onKeyDown={(event) => {
        if (isImage && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          handleClick();
        }
      }}
    >
      {isImage ? (
        <div className="size-14 rounded-lg overflow-hidden shrink-0 bg-background-muted border border-border-dark">
          <img
            src={thumbnailUrl}
            alt={props.attachment.name}
            className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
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
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <TruncateText as="p" className="text-sm font-medium text-text-primary">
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
      <div className="flex items-center gap-1 opacity-100 2xl:opacity-0 2xl:pointer-events-none 2xl:group-hover:opacity-100 2xl:group-hover:pointer-events-auto transition-opacity">
        <IconButton
          variant="ghost"
          size="sm"
          icon={DownloadSimpleIcon}
          iconProps={{ className: 'size-4' }}
          tooltip={t('common.download')}
          tooltipContentProps={{ side: 'top' }}
          className="size-8 p-0"
          onClick={(event) => {
            event.stopPropagation();
            props.patientAttachments.handleDownload(props.attachment);
          }}
        />
        {props.canDelete && (
          <IconButton
            variant="ghost"
            size="sm"
            icon={TrashIcon}
            iconProps={{ className: 'size-4' }}
            tooltip={t('common.delete')}
            tooltipContentProps={{ side: 'top' }}
            className="size-8 p-0 text-error hover:text-error hover:bg-error/10"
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
