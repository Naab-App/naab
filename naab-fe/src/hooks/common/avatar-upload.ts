import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface AvatarUploadPropsHook {
  name: string;
  imageUrl?: string | null;
  disabled?: boolean;
  isUploading?: boolean;
  isDeleting?: boolean;
  onValidate?: (file: File) => string | null;
  onUpload: (
    file: File,
    previewUrl: string
  ) => Promise<string | null | undefined | void>;
  onError?: (error: unknown) => void;
  onDelete?: () => Promise<void> | void;
}

interface RetainedPreview {
  previewUrl: string;
  confirmedImageUrl: string | null;
  acceptNextImageUrlChange: boolean;
}

function isBlobUrl(url: string | null | undefined): url is string {
  return typeof url === 'string' && url.startsWith('blob:');
}

export function useAvatarUpload(props: AvatarUploadPropsHook) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLocallyProcessing, setIsLocallyProcessing] = useState(false);
  const [isOptimisticallyDeleted, setIsOptimisticallyDeleted] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const previousImageUrlRef = useRef(props.imageUrl ?? null);
  const retainedPreviewRef = useRef<RetainedPreview | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const disabled = props.disabled ?? false;
  const isUploading = props.isUploading ?? false;
  const isDeleting = props.isDeleting ?? false;
  const isDisabled = disabled || isUploading || isLocallyProcessing;
  const currentImage = isOptimisticallyDeleted
    ? null
    : (previewUrl ?? props.imageUrl ?? null);

  const initials = useMemo(() => {
    if (!props.name) return '';

    return props.name
      .split(' ')
      .filter((v) => !!v)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [props.name]);

  useEffect(() => {
    return () => {
      if (isBlobUrl(blobUrlRef.current)) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  const revokePreviousBlob = useCallback(() => {
    if (isBlobUrl(blobUrlRef.current)) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    const nextImageUrl = props.imageUrl ?? null;

    if (previousImageUrlRef.current === nextImageUrl) {
      return;
    }

    previousImageUrlRef.current = nextImageUrl;

    if (isOptimisticallyDeleted) {
      if (nextImageUrl !== null) {
        setIsOptimisticallyDeleted(false);
      }

      return;
    }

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
    revokePreviousBlob();
    setPreviewUrl(null);
  }, [
    isLocallyProcessing,
    isOptimisticallyDeleted,
    props.imageUrl,
    previewUrl,
    revokePreviousBlob
  ]);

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

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isDisabled) {
        event.target.value = '';

        return;
      }
      const file = event.target.files?.[0];
      if (!file) return;

      if (props.onValidate) {
        const validationMessage = props.onValidate(file);
        if (validationMessage) {
          props.onError?.(new Error(validationMessage));
          event.target.value = '';

          return;
        }
      }

      retainedPreviewRef.current = null;
      revokePreviousBlob();
      const imageUrlBeforeUpload = previousImageUrlRef.current;
      const nextPreviewUrl = URL.createObjectURL(file);
      blobUrlRef.current = nextPreviewUrl;
      setIsOptimisticallyDeleted(false);
      setPreviewUrl(nextPreviewUrl);
      setIsLocallyProcessing(true);

      const toastId = toast.loading(t('fileUpload.uploadingPhoto'), {
        duration: Number.POSITIVE_INFINITY
      });

      try {
        const uploadedImageUrl = await props.onUpload(file, nextPreviewUrl);
        const didImageUrlChangeDuringUpload =
          previousImageUrlRef.current !== imageUrlBeforeUpload;
        retainedPreviewRef.current = {
          confirmedImageUrl:
            typeof uploadedImageUrl === 'string' && uploadedImageUrl
              ? uploadedImageUrl
              : previousImageUrlRef.current,
          previewUrl: nextPreviewUrl,
          acceptNextImageUrlChange: !didImageUrlChangeDuringUpload
        };
        toast.success(t('fileUpload.photoUploaded'), {
          id: toastId,
          duration: 4000
        });
      } catch {
        retainedPreviewRef.current = null;
        setPreviewUrl(null);
        if (blobUrlRef.current === nextPreviewUrl) {
          blobUrlRef.current = null;
        }
        URL.revokeObjectURL(nextPreviewUrl);
        toast.error(t('fileUpload.photoUploadFailed'), {
          id: toastId,
          duration: 4000
        });
      } finally {
        setIsLocallyProcessing(false);
        event.target.value = '';
      }
    },
    [isDisabled, props, revokePreviousBlob, t]
  );

  const openDeleteDialog = useCallback(() => {
    setIsDeleteDialogOpen(true);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (!isDeleting) {
      setIsDeleteDialogOpen(false);
    }
  }, [isDeleting]);

  const handleConfirmDelete = useCallback(async () => {
    if (!props.onDelete) {
      return;
    }

    const wasOptimisticallyDeleted = isOptimisticallyDeleted;
    retainedPreviewRef.current = null;
    revokePreviousBlob();
    setPreviewUrl(null);
    setIsOptimisticallyDeleted(true);

    try {
      await props.onDelete();
      setIsDeleteDialogOpen(false);
    } catch (error) {
      setIsOptimisticallyDeleted(wasOptimisticallyDeleted);
      props.onError?.(error);
    }
  }, [isOptimisticallyDeleted, props, revokePreviousBlob]);

  return {
    inputRef,
    isDisabled,
    isDeleting,
    isLocallyProcessing,
    currentImage,
    initials,
    isDeleteDialogOpen,
    handlePickFile,
    handleKeyDown,
    handleFileChange,
    openDeleteDialog,
    closeDeleteDialog,
    handleConfirmDelete
  };
}
