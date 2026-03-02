import { UploadSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PendingUploadRow } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/pending-upload-row';
import { UploadIllustration } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-illustration';
import type { UploadAttachmentsDialogUiHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import { cn } from '@/utils/common/cn';

const FILE_SIZES = [
  'B',
  'KB',
  'MB',
  'GB',
  'TB',
  'PB',
  'EB',
  'ZB',
  'YB'
] as const;

function formatBytes(
  bytes: number,
  t: (key: string) => string,
  decimals = 2
): string {
  if (!+bytes) return `0 ${t('common.fileSize.B')}`;
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unit = FILE_SIZES[i] || FILE_SIZES[FILE_SIZES.length - 1];

  return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${t(`common.fileSize.${unit}`)}`;
}

interface UploadAttachmentsDialogProps {
  uploadAttachmentsDialogUi: UploadAttachmentsDialogUiHook;
}

export function UploadAttachmentsDialog(props: UploadAttachmentsDialogProps) {
  const { t } = useTranslation();
  const ui = props.uploadAttachmentsDialogUi;
  const {
    isOpen,
    handleOpenChange,
    handleSubmit,
    removePendingFile,
    pendingUploads,
    isUploading,
    acceptedFileTypes,
    maxFileSize,
    canSubmit,
    uploadedCount,
    canUploadByPermission,
    isStorageFull,
    hasFiles,
    canUpload,
    isDragActive,
    fileInputRef,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileInputChange,
    triggerFileInput
  } = ui;

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.uploadAttachmentsDialog.title')}
      icon={UploadSimpleIcon}
      disableAnimations
      maxWidth="md:max-w-[520px]"
      bodyClassName="hide-scrollbar"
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
    >
      <div className="flex flex-col">
        <div
          role={canUpload ? 'button' : undefined}
          tabIndex={canUpload ? 0 : undefined}
          className={cn(
            'mx-6 rounded-xl border-2 border-dashed',
            isStorageFull
              ? 'border-destructive/50 bg-destructive/5'
              : isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-border-default bg-background-surface/30',
            canUpload && 'hover:border-primary/50 hover:bg-primary/5',
            canUpload &&
              'cursor-pointer focus:outline-none focus:border-primary/50 focus:bg-primary/5'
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
                <UploadIllustration />
                <div className="flex flex-col gap-1 text-center">
                  <p className="text-sm text-text-secondary">
                    <span className="text-primary font-medium">
                      {t('fileUpload.clickToUpload')}
                    </span>{' '}
                    {t('fileUpload.orDragDrop')}
                  </p>
                  <p className="text-xs text-text-tertiary">
                    ({t('fileUpload.maxFileSize')}:{' '}
                    {formatBytes(maxFileSize, t)})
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
        {hasFiles && (
          <div className="border-t border-border-subtle mt-4">
            <div className="px-6 py-3">
              <p className="text-sm font-medium text-text-primary">
                {isUploading
                  ? t('patientDetail.uploadAttachmentsDialog.uploadingFiles')
                  : t(
                      'patientDetail.uploadAttachmentsDialog.filesReadyToAttach',
                      {
                        count: uploadedCount
                      }
                    )}
              </p>
            </div>
            <div className="max-h-[240px] overflow-y-auto hide-scrollbar">
              {pendingUploads.map((upload) => (
                <PendingUploadRow
                  key={upload.id}
                  upload={upload}
                  onRemove={() => removePendingFile(upload.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </DialogWrapper>
  );
}
