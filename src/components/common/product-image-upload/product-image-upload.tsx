import { CloudArrowUpIcon, PackageIcon, XIcon } from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common';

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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDeleteHovered, setIsDeleteHovered] = useState(false);
  const previousImageUrlRef = useRef(props.imageUrl);

  const isUploading = props.isUploading ?? false;
  const isDisabled = props.disabled || isUploading;
  const currentImage = previewUrl ?? props.imageUrl ?? null;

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
    if (isDisabled) return;
    inputRef.current?.click();
  }, [isDisabled]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (isDisabled) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handlePickFile();
      }
    },
    [isDisabled, handlePickFile]
  );

  const processFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) return;

      const nextPreviewUrl = URL.createObjectURL(file);
      setPreviewUrl(nextPreviewUrl);

      try {
        await props.onUpload(file, nextPreviewUrl);
      } catch {
        setPreviewUrl(null);
      }
    },
    [props]
  );

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      await processFile(file);
      event.target.value = '';
    },
    [processFile]
  );

  const handleDragOver = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (!isDisabled) {
        setIsDragOver(true);
      }
    },
    [isDisabled]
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

      if (isDisabled) return;

      const file = event.dataTransfer.files[0];
      if (file) {
        await processFile(file);
      }
    },
    [isDisabled, processFile]
  );

  const handleDelete = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();
      props.onDelete?.();
    },
    [props]
  );

  return (
    <div className={cn('relative', props.className)}>
      <div
        className={cn(
          'relative overflow-hidden rounded-xl border-2 transition-all duration-200',
          'flex items-center justify-center',
          currentImage
            ? isDeleteHovered
              ? 'border-error bg-background-surface'
              : 'border-transparent bg-background-surface'
            : 'border-border-default bg-background-base shadow-sm',
          isDragOver && !currentImage && 'border-primary bg-primary/5',
          isDisabled
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer hover:border-primary/50 hover:bg-background-surface'
        )}
        style={{ aspectRatio: '16/9' }}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        aria-label={t('stock.form.uploadImage')}
        aria-disabled={isDisabled}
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
            <div className="space-y-1">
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

        {isUploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background-base/80 backdrop-blur-sm">
            <LoadingSpinner size="sm" color="default" removePadding />
          </div>
        )}
      </div>

      {currentImage && props.onDelete && !isUploading && (
        <button
          type="button"
          className={cn(
            'absolute -end-2 -top-2 z-10',
            'flex size-7 items-center justify-center',
            'rounded-full border border-border-default bg-background-base shadow-sm',
            'cursor-pointer transition-colors duration-200',
            'hover:border-error hover:bg-red-50'
          )}
          onClick={handleDelete}
          onMouseEnter={() => setIsDeleteHovered(true)}
          onMouseLeave={() => setIsDeleteHovered(false)}
          aria-label={t('common.delete')}
        >
          <XIcon size={14} weight="bold" className="text-text-secondary" />
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleFileChange}
      />
    </div>
  );
}
