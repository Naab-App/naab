import { useState } from 'react';

import {
  DownloadSimpleIcon,
  FileIcon,
  FilePdfIcon,
  FileTextIcon,
  FirstAidKitIcon,
  ImageIcon,
  PlusIcon,
  TrashIcon,
  XIcon
} from '@phosphor-icons/react';
import type { Locale } from 'date-fns';
import { format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { DeleteAttachmentDialog } from './delete-attachment-dialog';
import { TruncateText } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/permissions';
import { type LimitCheckResult, usePermissions } from '@/hooks/common';
import type {
  AttachmentType,
  PatientAttachment,
  PatientAttachmentsHook
} from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { cn } from '@/utils/common';
import { UploadIllustration } from './upload-attachements-dialog/upload-illustration';

interface AttachmentsSectionProps {
  patientAttachments: PatientAttachmentsHook;
  onUploadClick: () => void;
  storageLimit: LimitCheckResult;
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

function getTypeStyles(type: AttachmentType) {
  switch (type) {
    case 'xray':
      return {
        iconBg: 'bg-blue-500/10',
        iconColor: 'text-blue-600',
        ring: 'ring-blue-500/20',
        badge: 'bg-blue-50 text-blue-700 border-blue-200'
      };
    case 'image':
      return {
        iconBg: 'bg-emerald-500/10',
        iconColor: 'text-emerald-600',
        ring: 'ring-emerald-500/20',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
      };
    case 'lab_result':
      return {
        iconBg: 'bg-violet-500/10',
        iconColor: 'text-violet-600',
        ring: 'ring-violet-500/20',
        badge: 'bg-violet-50 text-violet-700 border-violet-200'
      };
    case 'document':
      return {
        iconBg: 'bg-amber-500/10',
        iconColor: 'text-amber-600',
        ring: 'ring-amber-500/20',
        badge: 'bg-amber-50 text-amber-700 border-amber-200'
      };
    default:
      return {
        iconBg: 'bg-gray-500/10',
        iconColor: 'text-gray-600',
        ring: 'ring-gray-500/20',
        badge: 'bg-gray-50 text-gray-700 border-gray-200'
      };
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
            <TruncateText
              as="p"
              className="text-white text-sm font-medium"
            >
              {dialogProps.attachment.name}
            </TruncateText>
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
  const { t } = useTranslation();
  const extension = cardProps.patientAttachments.getFileExtension(
    cardProps.attachment.name
  );
  const typeStyles = getTypeStyles(cardProps.attachment.type);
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
        'group relative flex items-center gap-3 p-3 rounded-xl border border-border-default bg-background-card hover:bg-background-surface/60 transition-all duration-200',
        isImage && 'cursor-pointer hover:shadow-sm'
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
        <div className="size-14 rounded-lg overflow-hidden shrink-0 bg-background-muted border border-border-dark">
          <img
            src={thumbnailUrl}
            alt={cardProps.attachment.name}
            className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
            loading="lazy"
          />
        </div>
      ) : (
        <div
          className={cn(
            'size-14 rounded-lg flex items-center justify-center ring-1 shrink-0',
            typeStyles.iconBg,
            typeStyles.iconColor,
            typeStyles.ring
          )}
        >
          {getFileIcon(cardProps.attachment.type, extension)}
        </div>
      )}
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <TruncateText
          as="p"
          className="text-sm font-medium text-text-primary"
        >
          {cardProps.attachment.name}
        </TruncateText>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={cn('text-[10px] py-0 h-5', typeStyles.badge)}
          >
            {cardProps.patientAttachments.typeLabels[cardProps.attachment.type]}
          </Badge>
          <span className="text-xs text-text-tertiary">
            {cardProps.patientAttachments.formatFileSize(
              cardProps.attachment.size
            )}
          </span>
          <span className="text-xs text-text-tertiary hidden sm:inline">
            {format(parseISO(cardProps.attachment.uploadedAt), 'd MMM yyyy', {
              locale: cardProps.locale
            })}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="size-8 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  cardProps.patientAttachments.handleDownload(
                    cardProps.attachment
                  );
                }}
              >
                <DownloadSimpleIcon className="size-4" />
              </Button>
            }
          />
          <TooltipContent side="top">
            {t('common.download' as never)}
          </TooltipContent>
        </Tooltip>
        {cardProps.canDelete && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  className="size-8 p-0 text-error hover:text-error hover:bg-error/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    cardProps.patientAttachments.requestDelete(
                      cardProps.attachment
                    );
                  }}
                >
                  <TrashIcon className="size-4" />
                </Button>
              }
            />
            <TooltipContent side="top">
              {t('common.delete' as never)}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

function EmptyState(emptyProps: {
  onUploadClick: () => void;
  canUpload: boolean;
  isStorageFull: boolean;
  storageMessage?: string;
}) {
  const { t } = useTranslation();

  const content = (
    <>
      <div className="relative">
        <div className="absolute -inset-4 bg-primary/5 rounded-full blur-xl" />
        <UploadIllustration className="relative size-24" />
      </div>
      <h3 className="text-lg font-semibold text-text-primary mb-1">
        {t('patientDetail.attachments.emptyTitle' as never)}
      </h3>
      <p className="text-sm text-text-secondary text-center max-w-sm">
        {t('patientDetail.attachments.dragDropHint' as never)}
      </p>
    </>
  );

  if (!emptyProps.canUpload) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div className="flex flex-col items-center justify-center py-12 px-4 cursor-not-allowed opacity-60">
              {content}
            </div>
          }
        />
        <TooltipContent variant="error" className="max-w-xs">
          {t('errors.permissionDenied')}
        </TooltipContent>
      </Tooltip>
    );
  }

  if (emptyProps.isStorageFull) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div className="flex flex-col items-center justify-center py-12 px-4 cursor-not-allowed opacity-60">
              {content}
            </div>
          }
        />
        <TooltipContent variant="error" className="max-w-xs">
          {emptyProps.storageMessage}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={emptyProps.onUploadClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          emptyProps.onUploadClick();
        }
      }}
      className="flex flex-col items-center justify-center py-12 px-4 cursor-pointer rounded-lg transition-colors hover:bg-muted/50"
    >
      {content}
    </div>
  );
}

function AttachmentsList(listProps: {
  attachments: PatientAttachment[];
  patientAttachments: PatientAttachmentsHook;
  locale: Locale;
  onImageClick: (attachment: PatientAttachment) => void;
  canDelete: boolean;
  canUpload: boolean;
  onUploadClick: () => void;
  isStorageFull: boolean;
  storageMessage?: string;
}) {
  const { t } = useTranslation();
  const attachmentCount = listProps.attachments.length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-medium">
            {t('patientDetail.attachments.count', { count: attachmentCount })}
          </Badge>
        </div>
        {!listProps.canUpload ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled
                    className="gap-1.5"
                  >
                    <PlusIcon className="size-4" weight="bold" />
                    {t('patientDetail.attachments.uploadButton' as never)}
                  </Button>
                </span>
              }
            />
            <TooltipContent variant="error" className="max-w-xs">
              {t('errors.permissionDenied')}
            </TooltipContent>
          </Tooltip>
        ) : listProps.isStorageFull ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled
                    className="gap-1.5"
                  >
                    <PlusIcon className="size-4" weight="bold" />
                    {t('patientDetail.attachments.uploadButton' as never)}
                  </Button>
                </span>
              }
            />
            <TooltipContent variant="error" className="max-w-xs">
              {listProps.storageMessage}
            </TooltipContent>
          </Tooltip>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={listProps.onUploadClick}
            className="gap-1.5"
          >
            <PlusIcon className="size-4" weight="bold" />
            {t('patientDetail.attachments.uploadButton' as never)}
          </Button>
        )}
      </div>
      <div className="grid gap-2">
        {listProps.attachments.map((attachment) => (
          <AttachmentCard
            key={attachment.id}
            attachment={attachment}
            patientAttachments={listProps.patientAttachments}
            locale={listProps.locale}
            onImageClick={listProps.onImageClick}
            canDelete={listProps.canDelete}
          />
        ))}
      </div>
    </div>
  );
}

export function AttachmentsSection(props: AttachmentsSectionProps) {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canView = isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);
  const canUpload = canView && hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canDelete = canView && hasPermission(PERMISSIONS.UPLOADS_DELETE);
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
  const isStorageFull = !props.storageLimit.allowed;
  const hasAttachments = props.patientAttachments.attachments.length > 0;

  if (!canView) {
    return null;
  }

  return (
    <div>
      {hasAttachments ? (
        <AttachmentsList
          attachments={props.patientAttachments.attachments}
          patientAttachments={props.patientAttachments}
          locale={locale}
          onImageClick={handleImageClick}
          canDelete={canDelete}
          canUpload={canUpload}
          onUploadClick={props.onUploadClick}
          isStorageFull={isStorageFull}
          storageMessage={props.storageLimit.message ?? undefined}
        />
      ) : (
        <EmptyState
          onUploadClick={props.onUploadClick}
          canUpload={canUpload}
          isStorageFull={isStorageFull}
          storageMessage={props.storageLimit.message ?? undefined}
        />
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
