import {
  type DragEvent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import {
  CheckCircleIcon,
  TrashIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  XIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper/dialog-wrapper';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions, useSubscriptionLimit } from '@/hooks/common';
import type {
  PendingUpload,
  UploadAttachmentsDialogHook
} from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { cn } from '@/utils/common';
import { getAttachmentAppearance } from '../attachment-file-appearance';
import { UploadIllustration } from './upload-illustration';

const FILE_SIZES = [
  'Bytes',
  'KB',
  'MB',
  'GB',
  'TB',
  'PB',
  'EB',
  'ZB',
  'YB'
] as const;

const DRAG_LEAVE_TIMEOUT_MS = 200;

function formatBytes(bytes: number, decimals = 2): string {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unit = FILE_SIZES[i] || FILE_SIZES[FILE_SIZES.length - 1];
  return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${unit}`;
}

interface PendingUploadRowProps {
  upload: PendingUpload;
  onRemove: () => void;
}

function PendingUploadRow(props: PendingUploadRowProps) {
  const { t } = useTranslation();
  const isUploading = props.upload.status === 'uploading';
  const isUploaded = props.upload.status === 'uploaded';
  const isError = props.upload.status === 'error';
  const isImage = props.upload.contentType.toLowerCase().startsWith('image/');
  const [isImagePreviewError, setIsImagePreviewError] = useState(false);
  const appearance = getAttachmentAppearance({
    contentType: props.upload.contentType,
    fileName: props.upload.file.name
  });

  useEffect(() => {
    setIsImagePreviewError(false);
  }, [props.upload.id, props.upload.blobUrl]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle last:border-b-0"
    >
      <div
        className={cn(
          'size-10 rounded-lg flex items-center justify-center ring-1 shrink-0 overflow-hidden',
          appearance.iconClassName
        )}
      >
        {isImage && !isImagePreviewError ? (
          <img
            src={props.upload.blobUrl}
            alt={props.upload.file.name}
            className="h-full w-full object-cover"
            onError={() => setIsImagePreviewError(true)}
          />
        ) : (
          appearance.icon
        )}
      </div>
      <div className="flex-1 min-w-0">
        <TruncateText
          as="p"
          className="text-sm font-medium text-text-primary text-start"
        >
          {props.upload.file.name}
        </TruncateText>
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <span>{formatBytes(props.upload.file.size)}</span>
          <span>•</span>
          {isUploading && (
            <span className="text-primary">{t('fileUpload.uploading')}</span>
          )}
          {isUploaded && (
            <span className="text-success flex items-center gap-1">
              <CheckCircleIcon className="size-3" weight="fill" />
              {t('fileUpload.ready')}
            </span>
          )}
          {isError && (
            <span className="text-destructive">{props.upload.error}</span>
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          'size-8 p-0',
          isUploaded
            ? 'text-text-secondary hover:text-destructive hover:bg-destructive/10'
            : 'text-text-secondary hover:text-text-primary'
        )}
        onClick={props.onRemove}
        disabled={isUploading}
      >
        {isUploaded ? (
          <TrashIcon className="size-4" weight="duotone" />
        ) : (
          <XIcon className="size-4" weight="bold" />
        )}
      </Button>
    </motion.div>
  );
}

interface UploadAttachmentsDialogProps {
  uploadAttachmentsDialog: UploadAttachmentsDialogHook;
}

export function UploadAttachmentsDialog(props: UploadAttachmentsDialogProps) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const canUploadByPermission =
    permissions.isPermissionsReady && permissions.hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const [isDragging, setIsDragging] = useState(false);
  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storageLimit = useSubscriptionLimit('storage');
  const isStorageFull = !storageLimit.allowed;

  const {
    isOpen,
    handleOpenChange,
    handleSubmit,
    handleFilesSelect,
    removePendingFile,
    pendingUploads,
    isUploading,
    isSubmitting,
    acceptedFileTypes,
    maxFileSize,
    canSubmit,
    uploadedCount
  } = props.uploadAttachmentsDialog;

  const hasFiles = pendingUploads.length > 0;
  const canUpload = !isStorageFull && canUploadByPermission;
  const isDragActive = isDragging || isGlobalDragging;
  const showGlow = isDragActive && canUpload;

  const resetGlobalDrag = useCallback(() => {
    if (dragTimeoutRef.current) {
      clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = null;
    }
    setIsGlobalDragging(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetGlobalDrag();
      return;
    }

    const onDragOver = (e: globalThis.DragEvent) => {
      e.preventDefault();
      if (!e.dataTransfer?.types?.includes('Files')) return;
      setIsGlobalDragging(true);
      if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = setTimeout(() => {
        setIsGlobalDragging(false);
      }, DRAG_LEAVE_TIMEOUT_MS);
    };

    const onDrop = (e: globalThis.DragEvent) => {
      e.preventDefault();
      resetGlobalDrag();
      if (!canUpload) return;
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length > 0) {
        handleFilesSelect(files);
      }
    };

    const onDragEnd = () => {
      resetGlobalDrag();
    };

    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', onDragEnd);

    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', onDragEnd);
      if (dragTimeoutRef.current) clearTimeout(dragTimeoutRef.current);
    };
  }, [isOpen, canUpload, handleFilesSelect, resetGlobalDrag]);

  const handleDragOver = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!canUpload) return;
      setIsDragging(true);
    },
    [canUpload]
  );

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      resetGlobalDrag();
      if (!canUpload) return;
      const droppedFiles = e.dataTransfer.files;
      if (droppedFiles.length > 0) {
        handleFilesSelect(droppedFiles);
      }
    },
    [handleFilesSelect, canUpload, resetGlobalDrag]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!canUpload) {
        if (e.target) e.target.value = '';
        return;
      }
      const selectedFiles = e.target.files;
      if (selectedFiles && selectedFiles.length > 0) {
        handleFilesSelect(selectedFiles);
      }
      if (e.target) e.target.value = '';
    },
    [canUpload, handleFilesSelect]
  );

  const triggerFileInput = useCallback(() => {
    if (!canUpload) return;
    fileInputRef.current?.click();
  }, [canUpload]);

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.uploadAttachmentsDialog.title')}
      description={t('patientDetail.uploadAttachmentsDialog.description')}
      icon={UploadSimpleIcon}
      maxWidth="md:max-w-[520px]"
      isLoading={isSubmitting}
      cancelLabel={t('common.cancel')}
      confirmLabel={
        uploadedCount > 0
          ? t('patientDetail.uploadAttachmentsDialog.attachFiles', {
            count: uploadedCount
          })
          : t('patientDetail.uploadAttachmentsDialog.attach')
      }
      onConfirm={handleSubmit}
      confirmDisabled={!canSubmit}
      contentClassName={cn(
        'transition-[filter,border-color] duration-300',
        showGlow && 'animate-dialog-drag-glow'
      )}
    >
      <div className="flex flex-col">
        <div
          role={canUpload ? 'button' : undefined}
          tabIndex={canUpload ? 0 : undefined}
          className={cn(
            'mx-6 mb-4 rounded-xl border-2 border-dashed transition-all duration-200',
            isStorageFull
              ? 'border-destructive/50 bg-destructive/5'
              : isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-border-default bg-background-surface/30',
            canUpload && 'hover:border-primary/50 hover:bg-primary/5',
            canUpload &&
            'cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2'
          )}
          onClick={canUpload ? triggerFileInput : undefined}
          onKeyDown={
            canUpload
              ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerFileInput();
                }
              }
              : undefined
          }
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center justify-center py-8 px-4">
            {isStorageFull ? (
              <>
                <div className="mb-4 flex items-center justify-center size-16 rounded-full bg-destructive/10">
                  <WarningCircleIcon
                    weight="duotone"
                    className="size-10 text-destructive"
                  />
                </div>
                <div className="flex flex-col gap-1 text-center">
                  <p className="text-sm font-medium text-destructive">
                    {t('patientDetail.attachments.storageFullTitle')}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {t('patientDetail.attachments.storageFullDescription')}
                  </p>
                </div>
              </>
            ) : !canUploadByPermission ? (
              <div className="flex flex-col gap-1 text-center">
                <p className="text-sm font-medium text-text-primary">
                  {t('errors.permissionDenied')}
                </p>
              </div>
            ) : (
              <>
                <motion.div
                  animate={
                    isDragActive
                      ? { scale: [1, 1.04, 1] }
                      : { scale: 1 }
                  }
                  transition={
                    isDragActive
                      ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.2 }
                  }
                >
                  <UploadIllustration />
                </motion.div>
                <div className="flex flex-col gap-1 text-center">
                  <p className="text-sm text-text-secondary">
                    <span className="text-primary font-medium">
                      {t('fileUpload.clickToUpload')}
                    </span>{' '}
                    {t('fileUpload.orDragDrop')}
                  </p>
                  <p className="text-xs text-text-tertiary">
                    ({t('fileUpload.maxFileSize')}: {formatBytes(maxFileSize)})
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={
            acceptedFileTypes.length > 0
              ? acceptedFileTypes.join(',')
              : undefined
          }
          disabled={!canUpload}
          onChange={handleFileInputChange}
          className="sr-only"
          aria-label={t('fileUpload.selectFiles')}
        />
        <AnimatePresence>
          {hasFiles && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="border-t border-border-subtle">
                <div className="px-6 py-3">
                  <p className="text-sm font-medium text-text-primary">
                    {isUploading
                      ? t(
                        'patientDetail.uploadAttachmentsDialog.uploadingFiles'
                      )
                      : t(
                        'patientDetail.uploadAttachmentsDialog.filesReadyToAttach',
                        { count: uploadedCount }
                      )}
                  </p>
                </div>
                <div className="max-h-[240px] overflow-y-auto">
                  <AnimatePresence mode="popLayout">
                    {pendingUploads.map((upload) => (
                      <PendingUploadRow
                        key={upload.id}
                        upload={upload}
                        onRemove={() => removePendingFile(upload.id)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DialogWrapper>
  );
}
