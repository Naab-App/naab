import { useState } from 'react';

import {
  DownloadSimpleIcon,
  PlusIcon,
  TrashIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { formatDate } from '@/utils/common';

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
import { getAttachmentAppearance } from './attachment-file-appearance';
import { UploadIllustration } from './upload-attachements-dialog/upload-illustration';

interface AttachmentsSectionProps {
  patientAttachments: PatientAttachmentsHook;
  onUploadClick: () => void;
  storageLimit: LimitCheckResult;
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
  language: string;
  onImageClick: (attachment: PatientAttachment) => void;
  canDelete: boolean;
}) {
  const { t } = useTranslation();
  const appearance = getAttachmentAppearance({
    type: cardProps.attachment.type,
    contentType: cardProps.attachment.contentType,
    fileName: cardProps.attachment.name
  });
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
            appearance.iconClassName
          )}
        >
          {appearance.icon}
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
            className={cn('text-[10px] py-0 h-5', appearance.badgeClassName)}
          >
            {cardProps.patientAttachments.typeLabels[cardProps.attachment.type]}
          </Badge>
          <span className="text-xs text-text-tertiary">
            {cardProps.patientAttachments.formatFileSize(
              cardProps.attachment.size
            )}
          </span>
          <span className="text-xs text-text-tertiary hidden sm:inline">
            {formatDate(cardProps.language, cardProps.attachment.uploadedAt)}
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
            {t('common.download')}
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
              {t('common.delete')}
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
        {t('patientDetail.attachments.emptyTitle')}
      </h3>
      <p className="text-sm text-text-secondary text-center max-w-sm">
        {t('patientDetail.attachments.dragDropHint')}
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
  language: string;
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
                    {t('patientDetail.attachments.uploadButton')}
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
                    {t('patientDetail.attachments.uploadButton')}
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
            {t('patientDetail.attachments.uploadButton')}
          </Button>
        )}
      </div>
      <div className="grid gap-2">
        {listProps.attachments.map((attachment) => (
          <AttachmentCard
            key={attachment.id}
            attachment={attachment}
            patientAttachments={listProps.patientAttachments}
            language={listProps.language}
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
          language={i18n.language}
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
