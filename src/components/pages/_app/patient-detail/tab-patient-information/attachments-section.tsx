import { useState } from 'react';

import {
  DownloadSimpleIcon,
  FilePdfIcon,
  FileTextIcon,
  FirstAidKitIcon,
  ImageIcon,
  FileIcon,
  PlusIcon,
  TrashIcon,
  XIcon
} from '@phosphor-icons/react';
import type { Locale } from 'date-fns';
import { format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { UploadIllustration } from '@/components/kokonutui/file-upload';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogClose } from '@/components/ui/dialog';
import { usePermissions } from '@/hooks/common';

import { DeleteAttachmentDialog } from './delete-attachment-dialog';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import type {
  AttachmentType,
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { cn } from '@/utils/common';

interface AttachmentsSectionProps {
  patientAttachments: PatientAttachmentsHook;
  onUploadClick: () => void;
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

function isImageType(type: AttachmentType): boolean {
  return type === 'image' || type === 'xray';
}

function ImagePreviewDialog(dialogProps: {
  attachment: PatientAttachment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientAttachments: PatientAttachmentsHook;
}) {
  if (!dialogProps.attachment) return null;
  return (
    <Dialog open={dialogProps.open} onOpenChange={dialogProps.onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="p-0 border-0 bg-transparent shadow-none md:max-w-[90vw] md:max-h-[90vh] w-auto"
      >
        <div className="relative flex flex-col items-center">
          <div className="absolute top-3 end-3 z-10 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="size-9 p-0 rounded-full bg-black/50 hover:bg-black/70 text-white border-0 backdrop-blur-sm"
              onClick={() =>
                dialogProps.patientAttachments.handleDownload(
                  dialogProps.attachment!
                )
              }
            >
              <DownloadSimpleIcon className="size-5" weight="bold" />
            </Button>
            <DialogClose asChild>
              <Button
                variant="secondary"
                size="sm"
                className="size-9 p-0 rounded-full bg-black/50 hover:bg-black/70 text-white border-0 backdrop-blur-sm"
              >
                <XIcon className="size-5" weight="bold" />
              </Button>
            </DialogClose>
          </div>
          <div className="relative max-w-[90vw] max-h-[85vh] overflow-hidden rounded-2xl">
            <img
              src={dialogProps.attachment.url}
              alt={dialogProps.attachment.name}
              className="max-w-full max-h-[85vh] object-contain rounded-2xl"
            />
          </div>
          <div className="absolute bottom-0 inset-x-0 bg-linear-to-t from-black/70 to-transparent p-4 pt-12 rounded-b-2xl">
            <p className="text-white text-sm font-medium truncate">
              {dialogProps.attachment.name}
            </p>
            <p className="text-white/70 text-xs">
              {dialogProps.patientAttachments.formatFileSize(
                dialogProps.attachment.size
              )}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function AttachmentCard(cardProps: {
  attachment: PatientAttachment;
  patientAttachments: PatientAttachmentsHook;
  locale: Locale;
  onImageClick: (attachment: PatientAttachment) => void;
  canDelete: boolean;
}) {
  const extension = cardProps.patientAttachments.getFileExtension(
    cardProps.attachment.name
  );
  const typeColor = getTypeColor(cardProps.attachment.type);
  const isImage = isImageType(cardProps.attachment.type);
  const thumbnailUrl =
    cardProps.attachment.thumbnailUrl ?? cardProps.attachment.url;
  const handleClick = () => {
    if (isImage) {
      cardProps.onImageClick(cardProps.attachment);
    }
  };
  return (
    <div
      className={cn(
        'flex items-center gap-3 p-3 rounded-lg border border-border-default bg-background-surface/30 hover:bg-background-surface/50 transition-colors group',
        isImage && 'cursor-pointer'
      )}
      onClick={handleClick}
      role={isImage ? 'button' : undefined}
      tabIndex={isImage ? 0 : undefined}
      onKeyDown={(e) => {
        if (isImage && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {isImage ? (
        <div className="size-12 rounded-lg overflow-hidden shrink-0 bg-background-muted">
          <img
            src={thumbnailUrl}
            alt={cardProps.attachment.name}
            className="size-full object-cover"
            loading="lazy"
          />
        </div>
      ) : (
        <div
          className={cn(
            'size-10 rounded-lg flex items-center justify-center ring-1 shrink-0',
            typeColor
          )}
        >
          {getFileIcon(cardProps.attachment.type, extension)}
        </div>
      )}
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
          onClick={(e) => {
            e.stopPropagation();
            cardProps.patientAttachments.handleDownload(cardProps.attachment);
          }}
        >
          <DownloadSimpleIcon className="size-4" />
        </Button>
        {cardProps.canDelete && (
          <Button
            variant="ghost"
            size="sm"
            className="size-8 p-0 text-error hover:text-error hover:bg-error/10"
            onClick={(e) => {
              e.stopPropagation();
              cardProps.patientAttachments.requestDelete(cardProps.attachment);
            }}
          >
            <TrashIcon className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export function AttachmentsSection(props: AttachmentsSectionProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const { role } = usePermissions();
  const canDelete = role !== 'dentist';
  const [selectedImage, setSelectedImage] = useState<PatientAttachment | null>(
    null
  );
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const handleImageClick = (attachment: PatientAttachment) => {
    setSelectedImage(attachment);
    setImageDialogOpen(true);
  };
  const handleDialogClose = (open: boolean) => {
    setImageDialogOpen(open);
    if (!open) {
      setTimeout(() => setSelectedImage(null), 200);
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={props.onUploadClick}
          className="gap-1.5"
        >
          <PlusIcon className="size-4" weight="bold" />
          {t('patientDetail.attachments.uploadButton' as never)}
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
              onImageClick={handleImageClick}
              canDelete={canDelete}
            />
          ))}
        </div>
      ) : (
        <Empty className="py-8">
          <EmptyMedia>
            <UploadIllustration />
          </EmptyMedia>
          <EmptyHeader>
            <EmptyTitle>
              {t('patientDetail.attachments.emptyTitle' as never)}
            </EmptyTitle>
            <EmptyDescription>
              {t('patientDetail.attachments.dragDropHint' as never)}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      <ImagePreviewDialog
        attachment={selectedImage}
        open={imageDialogOpen}
        onOpenChange={handleDialogClose}
        patientAttachments={props.patientAttachments}
      />
      <DeleteAttachmentDialog patientAttachments={props.patientAttachments} />
    </div>
  );
}
