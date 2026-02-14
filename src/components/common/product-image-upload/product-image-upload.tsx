import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudArrowUpIcon, PackageIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { UploadOverlay } from '@/components/common/upload-overlay/upload-overlay';
import { Button } from '@/components/ui/button';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { cn } from '@/utils/common/cn';

interface ProductImageUploadProps {
  imageUrl?: string | null;
  onUpload: (file: File, previewUrl: string) => Promise<void>;
  onDelete?: () => void;
  isUploading?: boolean;
  disabled?: boolean;
  className?: string;
}

export function ProductImageUpload(props: ProductImageUploadProps) {
  const { t } = useTranslation();
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canUpload = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canDelete = hasPermission(PERMISSIONS.UPLOADS_DELETE);
  const isUploadPermissionDenied = isPermissionsReady && !canUpload;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLocallyProcessing, setIsLocallyProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const previousImageUrlRef = useRef(props.imageUrl);

  const isUploading = props.isUploading ?? false;
  const isUploadDisabled =
    props.disabled || isUploading || isLocallyProcessing || !canUpload;
  const isDeleteDisabled = props.disabled || isUploading || !canDelete;
  const currentImage = previewUrl ?? props.imageUrl ?? null;
  const showUploadOverlay = isLocallyProcessing || isUploading;

  useEffect(() => {
    if (previousImageUrlRef.current !== props.imageUrl) {
      previousImageUrlRef.current = props.imageUrl;
      if (previewUrl) {
        setPreviewUrl(null);
      }
    }
  }, [props.imageUrl, previewUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handlePickFile = useCallback(() => {
    if (isUploadDisabled) return;
    inputRef.current?.click();
  }, [isUploadDisabled]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (isUploadDisabled) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handlePickFile();
      }
    },
    [isUploadDisabled, handlePickFile]
  );

  const processFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) return;

      const nextPreviewUrl = URL.createObjectURL(file);
      setPreviewUrl(nextPreviewUrl);
      setIsLocallyProcessing(true);

      try {
        await props.onUpload(file, nextPreviewUrl);
      } catch {
        setPreviewUrl(null);
      } finally {
        setIsLocallyProcessing(false);
      }
    },
    [props]
  );

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isUploadDisabled) {
        event.target.value = '';

        return;
      }
      const file = event.target.files?.[0];
      if (!file) return;

      await processFile(file);
      event.target.value = '';
    },
    [isUploadDisabled, processFile]
  );

  const handleDragOver = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (!isUploadDisabled) {
        setIsDragOver(true);
      }
    },
    [isUploadDisabled]
  );

  const handleDragLeave = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragOver(false);
    },
    []
  );

  const handleDrop = useCallback(
    async (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragOver(false);

      if (isUploadDisabled) return;

      const file = event.dataTransfer.files[0];
      if (file) {
        await processFile(file);
      }
    },
    [isUploadDisabled, processFile]
  );

  const handleDelete = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();
      if (isDeleteDisabled) return;
      props.onDelete?.();
    },
    [isDeleteDisabled, props]
  );

  return (
    <div className={cn('relative', props.className)}>
      <div
        className={cn(
          'relative overflow-hidden rounded-xl border-2 transition-all duration-200',
          'flex items-center justify-center',
          'border-border-default bg-background-base shadow-sm',
          isDragOver && !currentImage && 'border-primary bg-primary/5',
          isUploadDisabled
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer hover:border-primary/50 hover:bg-background-surface'
        )}
        style={{ aspectRatio: '16/9' }}
        role="button"
        tabIndex={isUploadDisabled ? -1 : 0}
        aria-label={t('stock.form.uploadImage')}
        aria-disabled={isUploadDisabled}
        title={
          isUploadPermissionDenied ? t('errors.permissionDenied') : undefined
        }
        onClick={handlePickFile}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {currentImage ? (
          <img
            src={currentImage}
            alt={t('stock.form.productImage')}
            loading="lazy"
            className="size-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-xl bg-primary/10">
              {isDragOver ? (
                <CloudArrowUpIcon
                  size={28}
                  weight="duotone"
                  className="text-primary"
                />
              ) : (
                <PackageIcon
                  size={28}
                  weight="duotone"
                  className="text-primary"
                />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-text-primary">
                {isDragOver
                  ? t('stock.form.dropImage')
                  : t('stock.form.clickToUpload')}
              </p>
              <p className="text-xs text-text-tertiary">
                {t('stock.form.dragAndDrop')}
              </p>
            </div>
          </div>
        )}
        <UploadOverlay
          isVisible={showUploadOverlay}
          spinnerSize="sm"
          className="bg-background-base/80"
        />
      </div>
      {currentImage &&
        props.onDelete &&
        !isDeleteDisabled &&
        !showUploadOverlay && (
          <Button
            variant="outline"
            size="equal"
            roundness="full"
            className="group absolute -end-2 -top-2 z-10 size-7 border-border-default bg-background-base shadow-sm hover:border-error hover:bg-error/10"
            onClick={handleDelete}
            aria-label={t('common.delete')}
          >
            <XIcon
              size={14}
              weight="bold"
              className="text-text-secondary transition-colors duration-200 group-hover:text-error"
            />
          </Button>
        )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        disabled={isUploadDisabled}
        className="sr-only"
        onChange={handleFileChange}
      />
    </div>
  );
}
