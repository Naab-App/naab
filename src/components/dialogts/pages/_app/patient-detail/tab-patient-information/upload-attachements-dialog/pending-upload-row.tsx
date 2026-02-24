import { useEffect, useState } from 'react';
import { CheckCircleIcon, TrashIcon, XIcon } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { getAttachmentAppearance } from '@/components/pages/_app/patient-detail/tab-patient-information/attachment-file-appearance';
import { IconButton } from '@/components/ui/icon-button';
import type { PendingUpload } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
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

interface PendingUploadRowProps {
  upload: PendingUpload;
  onRemove: () => void;
}

export function PendingUploadRow(props: PendingUploadRowProps) {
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
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-3 px-5 py-3 border-b border-border-subtle last:border-b-0"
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
          <span>{formatBytes(props.upload.file.size, t)}</span>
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
      <IconButton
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
        icon={
          isUploaded ? (
            <TrashIcon className="size-4" weight="duotone" />
          ) : (
            <XIcon className="size-4" weight="bold" />
          )
        }
        tooltip={isUploaded ? t('common.remove') : t('common.cancel')}
      />
    </motion.div>
  );
}
