import {
  DownloadSimpleIcon,
  FileIcon,
  FilePdfIcon,
  FileTextIcon,
  FirstAidKitIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import type { Locale } from 'date-fns';
import { format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { UploadAttachmentsDialog } from './upload-attachments-dialog';
import { Button } from '@/components/ui/button';
import type {
  AttachmentType,
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import type { UploadAttachmentsDialogHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { cn } from '@/utils/common';

interface AttachmentsSectionProps {
  patientAttachments: PatientAttachmentsHook;
  uploadAttachmentsDialog: UploadAttachmentsDialogHook;
}

interface AttachmentsSectionComponentProps {
  props: AttachmentsSectionProps;
}

function getFileIcon(type: AttachmentType, extension: string) {
  switch (type) {
    case 'xray':
      return <FirstAidKitIcon className="size-5" weight="duotone" />;
    case 'image':
      return <ImageIcon className="size-5" weight="duotone" />;
    case 'lab_result':
      return <FileTextIcon className="size-5" weight="duotone" />;
    case 'document':
      if (extension === 'PDF') {
        return <FilePdfIcon className="size-5" weight="duotone" />;
      }
      return <FileTextIcon className="size-5" weight="duotone" />;
    default:
      return <FileIcon className="size-5" weight="duotone" />;
  }
}

function getTypeColor(type: AttachmentType): string {
  switch (type) {
    case 'xray':
      return 'bg-blue-500/10 text-blue-600 ring-blue-500/20';
    case 'image':
      return 'bg-green-500/10 text-green-600 ring-green-500/20';
    case 'lab_result':
      return 'bg-purple-500/10 text-purple-600 ring-purple-500/20';
    case 'document':
      return 'bg-orange-500/10 text-orange-600 ring-orange-500/20';
    default:
      return 'bg-gray-500/10 text-gray-600 ring-gray-500/20';
  }
}

function AttachmentCard(cardProps: {
  attachment: PatientAttachment;
  patientAttachments: PatientAttachmentsHook;
  locale: Locale;
}) {
  const extension = cardProps.patientAttachments.getFileExtension(
    cardProps.attachment.name
  );
  const typeColor = getTypeColor(cardProps.attachment.type);

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border-default bg-background-surface/30 hover:bg-background-surface/50 transition-colors group">
      <div
        className={cn(
          'size-10 rounded-lg flex items-center justify-center ring-1',
          typeColor
        )}
      >
        {getFileIcon(cardProps.attachment.type, extension)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate max-w-[200px]">
          {cardProps.attachment.name}
        </p>
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <span>
            {cardProps.patientAttachments.typeLabels[cardProps.attachment.type]}
          </span>
          <span>•</span>
          <span>
            {cardProps.patientAttachments.formatFileSize(
              cardProps.attachment.size
            )}
          </span>
          <span>•</span>
          <span>
            {format(parseISO(cardProps.attachment.uploadedAt), 'd MMM yyyy', {
              locale: cardProps.locale
            })}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="sm"
          className="size-8 p-0"
          onClick={() =>
            cardProps.patientAttachments.handleDownload(cardProps.attachment)
          }
        >
          <DownloadSimpleIcon className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="size-8 p-0 text-error hover:text-error hover:bg-error/10"
          onClick={() =>
            cardProps.patientAttachments.handleDelete(cardProps.attachment.id)
          }
        >
          <TrashIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}

export function AttachmentsSection(
  componentProps: AttachmentsSectionComponentProps
) {
  const props = componentProps.props;
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;

  const handleUploadClick = () => {
    props.uploadAttachmentsDialog.handleOpenChange(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-text-secondary">
          {t('patientDetail.attachments.count' as never, {
            count: props.patientAttachments.attachments.length
          })}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={handleUploadClick}
          disabled={props.patientAttachments.isUploading}
        >
          <PlusIcon className="size-4 me-1.5" />
          {t('patientDetail.attachments.upload' as never)}
        </Button>
      </div>
      {props.patientAttachments.attachments.length > 0 ? (
        <div className="grid gap-2">
          {props.patientAttachments.attachments.map((attachment) => (
            <AttachmentCard
              key={attachment.id}
              attachment={attachment}
              patientAttachments={props.patientAttachments}
              locale={locale}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="size-12 rounded-full bg-background-surface flex items-center justify-center mb-3">
            <FileIcon className="size-6 text-text-tertiary" />
          </div>
          <p className="text-sm text-text-secondary">
            {t('patientDetail.attachments.empty' as never)}
          </p>
        </div>
      )}
      <UploadAttachmentsDialog
        props={{ uploadAttachmentsDialog: props.uploadAttachmentsDialog }}
      />
    </div>
  );
}
