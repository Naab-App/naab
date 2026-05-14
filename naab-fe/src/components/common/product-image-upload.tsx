import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudArrowUpIcon, PackageIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CachedImage } from '@/components/common/cached-image';
import { UploadOverlay } from '@/components/common/upload-overlay';
import { IconButton } from '@/components/ui/icon-button';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

interface ProductImageUploadProps {
  imageUrl?: string | null;
  onUpload: (file: File, previewUrl: string) => Promise<void>;
  onDelete?: () => void;
  isUploading?: boolean;
  disabled?: boolean;
  className?: string;
}

interface RetainedPreview {
  previewUrl: string;
  confirmedImageUrl: string | null;
  acceptNextImageUrlChange: boolean;
}

export function ProductImageUpload(props: ProductImageUploadProps) {
  const { t } = useTranslation();
  const touchScreen = useTouchScreen();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLocallyProcessing, setIsLocallyProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const previousImageUrlRef = useRef(props.imageUrl);
  const retainedPreviewRef = useRef<RetainedPreview | null>(null);

  const isUploading = props.isUploading ?? false;
  const isUploadDisabled = props.disabled || isUploading || isLocallyProcessing;
  const isDeleteDisabled = props.disabled || isUploading;
  const currentImage = previewUrl ?? props.imageUrl ?? null;
  const isUploadInProgress = isLocallyProcessing || isUploading;

  useEffect(() => {
    const nextImageUrl = props.imageUrl ?? null;
    if (previousImageUrlRef.current !== nextImageUrl) {
      previousImageUrlRef.current = nextImageUrl;

      if (!previewUrl || isLocallyProcessing) {
        return;
      }

      const retainedPreview = retainedPreviewRef.current;
      if (retainedPreview?.previewUrl === previewUrl) {
        if (retainedPreview.confirmedImageUrl === nextImageUrl) {
          if (retainedPreview.acceptNextImageUrlChange) {
            retainedPreviewRef.current = {
              ...retainedPreview,
              acceptNextImageUrlChange: false
            };
          }

          return;
        }

        if (retainedPreview.acceptNextImageUrlChange) {
          retainedPreviewRef.current = {
            ...retainedPreview,
            confirmedImageUrl: nextImageUrl,
            acceptNextImageUrlChange: false
          };

          return;
        }
      }

      retainedPreviewRef.current = null;
      setPreviewUrl(null);
    }
  }, [isLocallyProcessing, props.imageUrl, previewUrl]);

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

      const imageUrlBeforeUpload = previousImageUrlRef.current ?? null;
      const nextPreviewUrl = URL.createObjectURL(file);
      retainedPreviewRef.current = null;
      setPreviewUrl(nextPreviewUrl);
      setIsLocallyProcessing(true);

      const toastId = toast.loading(t('fileUpload.uploadingImage'), {
        duration: Number.POSITIVE_INFINITY
      });

      try {
        await props.onUpload(file, nextPreviewUrl);
        const didImageUrlChangeDuringUpload =
          (previousImageUrlRef.current ?? null) !== imageUrlBeforeUpload;
        retainedPreviewRef.current = {
          previewUrl: nextPreviewUrl,
          confirmedImageUrl: previousImageUrlRef.current ?? null,
          acceptNextImageUrlChange: !didImageUrlChangeDuringUpload
        };
        toast.success(t('fileUpload.imageUploaded'), {
          id: toastId,
          duration: 4000
        });
      } catch {
        retainedPreviewRef.current = null;
        setPreviewUrl(null);
        toast.error(t('fileUpload.imageUploadFailed'), {
          id: toastId,
          duration: 4000
        });
      } finally {
        setIsLocallyProcessing(false);
      }
    },
    [props, t]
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
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      retainedPreviewRef.current = null;
      setPreviewUrl(null);
      props.onDelete?.();
    },
    [isDeleteDisabled, previewUrl, props]
  );

  return (
    <div className={cn('group relative', props.className)}>
      <div
        className={cn(
          'relative overflow-hidden rounded-xl border transition-all duration-200',
          'flex items-center justify-center',
          'border-border-default bg-(--background-card) shadow-xs',
          isDragOver && !currentImage && 'border-primary bg-primary/5',
          isUploadDisabled
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer hover:border-primary/50 hover:bg-background-surface'
        )}
        style={{ aspectRatio: '16/9' }}
        role="button"
        tabIndex={isUploadDisabled ? -1 : 0}
        onClick={handlePickFile}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div
          className={cn(
            'size-full transition-opacity duration-200',
            isUploadInProgress && 'opacity-40'
          )}
        >
          {currentImage ? (
            <CachedImage
              src={currentImage}
              alt={t('stock.form.productImage')}
              className="size-full object-contain"
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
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
        </div>
        <UploadOverlay
          isVisible={isUploadInProgress}
          spinnerSize="xs"
          className="rounded-xl"
        />
      </div>
      {currentImage &&
        props.onDelete &&
        !isDeleteDisabled &&
        !isUploadInProgress && (
          <IconButton
            variant="ghost"
            size="equal"
            roundness="full"
            className={cn(
              'absolute -top-2 -end-2 size-6 bg-red-50 border border-red-200 shadow-sm hover:bg-red-100 transition-all duration-200 z-10 p-[5px]',
              touchScreen.hasTouchCapability
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
            )}
            onClick={handleDelete}
            icon={<XIcon className="size-4 text-error" weight="bold" />}
            tooltip={t('common.tooltips.deletePhoto')}
          />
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
