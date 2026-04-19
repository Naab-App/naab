import { useEffect, useState } from 'react';
import { CheckCircleIcon, TrashSimpleIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { getAttachmentAppearance } from '@/components/pages/_app/patient-detail/tab-patient-information/attachment-file-appearance';
import type { PendingUpload } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { cn } from '@/utils/common/cn';
import { resolveLocalizedMessage } from '@/utils/common/localized-message';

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
  const reduceMotion = useReducedMotion();
  const isUploading = props.upload.status === 'uploading';
  const isAttached = props.upload.status === 'attached';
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

  const statusTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.12, ease: 'easeInOut' as const };

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border p-3 transition-colors h-17',
        isError
          ? 'border-destructive/30 bg-destructive/5'
          : 'border-border-default bg-background-surface/40'
      )}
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
      <div className="min-w-0 flex-1 overflow-hidden">
        <TruncateText
          as="p"
          className="w-fit min-w-0 max-w-fit text-start text-sm font-medium text-text-primary"
        >
          {props.upload.file.name}
        </TruncateText>
        <div className="mt-0.5 flex h-5 items-center gap-1.5 text-xs text-text-secondary">
          <span className="shrink-0 tabular-nums">
            {formatBytes(props.upload.file.size, t)}
          </span>
          <span className="shrink-0 text-text-tertiary">·</span>
          <span className="min-h-5 min-w-0 flex-1">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={props.upload.status}
                className={cn(
                  'inline-flex h-5 w-full min-w-0 items-center gap-1 whitespace-nowrap',
                  isUploading && 'text-primary font-medium',
                  isAttached && 'text-success font-medium',
                  isError && 'text-destructive'
                )}
                initial={{ opacity: reduceMotion ? 1 : 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: reduceMotion ? 1 : 0 }}
                transition={statusTransition}
              >
                {isAttached ? (
                  <CheckCircleIcon
                    className="size-3.5 shrink-0"
                    weight="fill"
                  />
                ) : null}
                <span className="min-w-0 truncate">
                  {isUploading ? t('fileUpload.uploading') : null}
                  {isAttached ? t('fileUpload.completed') : null}
                  {isError
                    ? resolveLocalizedMessage(t, props.upload.error)
                    : null}
                </span>
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
      </div>
      <button
        type="button"
        className={cn(
          'size-7 flex items-center justify-center rounded-lg shrink-0 transition-colors cursor-pointer',
          isUploading
            ? 'text-text-tertiary hover:text-text-primary hover:bg-background-surface'
            : 'text-text-tertiary hover:text-destructive hover:bg-destructive/10'
        )}
        onClick={props.onRemove}
        disabled={isUploading}
        aria-label={isAttached ? t('common.delete') : t('common.cancel')}
      >
        {isAttached || isError ? (
          <TrashSimpleIcon className="size-4" weight="bold" />
        ) : (
          <XIcon className="size-4" weight="bold" />
        )}
      </button>
    </div>
  );
}
