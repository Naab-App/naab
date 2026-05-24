import { useEffect, useId, useState } from 'react';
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

function revokeBlobUrl(url: string | null) {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

export function ProductImageUpload(props: ProductImageUploadProps) {
  const { t } = useTranslation();
  const touchScreen = useTouchScreen();
  const inputId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLocallyProcessing, setIsLocallyProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const isUploading = props.isUploading ?? false;
  const isUploadDisabled = props.disabled || isUploading || isLocallyProcessing;
  const isDeleteDisabled = props.disabled || isUploading;
  const currentImage = previewUrl ?? props.imageUrl ?? null;
  const isUploadInProgress = isLocallyProcessing || isUploading;

  useEffect(() => {
    return () => revokeBlobUrl(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (isLocallyProcessing || !previewUrl) return;
    if ((props.imageUrl ?? null) !== previewUrl) {
      revokeBlobUrl(previewUrl);
      setPreviewUrl(null);
    }
  }, [isLocallyProcessing, props.imageUrl, previewUrl]);

  async function processFile(file: File) {
    if (!file.type.startsWith('image/')) return;

    const nextPreviewUrl = URL.createObjectURL(file);
    setPreviewUrl(nextPreviewUrl);
    setIsLocallyProcessing(true);

    const toastId = toast.loading(t('fileUpload.uploadingImage'), {
      duration: Number.POSITIVE_INFINITY
    });

    try {
      await props.onUpload(file, nextPreviewUrl);
      setPreviewUrl(null);
      toast.success(t('fileUpload.imageUploaded'), {
        id: toastId,
        duration: 4000
      });
    } catch {
      revokeBlobUrl(nextPreviewUrl);
      setPreviewUrl(null);
      toast.error(t('fileUpload.imageUploadFailed'), {
        id: toastId,
        duration: 4000
      });
    } finally {
      setIsLocallyProcessing(false);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || isUploadDisabled) return;
    void processFile(file);
  }

  function handleDragOver(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!isUploadDisabled) setIsDragOver(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragOver(false);
  }

  function handleDrop(event: React.DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragOver(false);
    if (isUploadDisabled) return;
    const file = event.dataTransfer.files[0];
    if (file) void processFile(file);
  }

  function handleDelete(event: React.MouseEvent) {
    event.stopPropagation();
    event.preventDefault();
    if (isDeleteDisabled) return;
    revokeBlobUrl(previewUrl);
    setPreviewUrl(null);
    props.onDelete?.();
  }

  return (
    <div className={cn('group relative', props.className)}>
      <label
        htmlFor={inputId}
        className={cn(
          'relative block overflow-hidden rounded-xl border transition-all duration-200',
          'flex items-center justify-center',
          'border-border-default bg-(--background-card) shadow-xs',
          isDragOver && !currentImage && 'border-primary bg-primary/5',
          isUploadDisabled
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer hover:border-primary/50 hover:bg-background-surface'
        )}
        style={{ aspectRatio: '16/9' }}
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
      </label>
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
        id={inputId}
        type="file"
        accept="image/*"
        disabled={isUploadDisabled}
        className="sr-only"
        onChange={handleFileChange}
      />
    </div>
  );
}
