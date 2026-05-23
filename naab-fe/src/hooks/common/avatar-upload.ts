import { useCallback, useEffect, useRef, useState } from 'react';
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

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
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

  const isDisabled =
    (props.disabled ?? false) ||
    (props.isUploading ?? false) ||
    isLocallyProcessing;
  const isDeleting = props.isDeleting ?? false;
  const currentImage = isOptimisticallyDeleted
    ? null
    : (previewUrl ?? props.imageUrl ?? null);
  const initials = props.name ? getInitials(props.name) : '';

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    const nextImageUrl = props.imageUrl ?? null;
    if (previousImageUrlRef.current === nextImageUrl) return;

    previousImageUrlRef.current = nextImageUrl;

    if (isOptimisticallyDeleted) {
      if (nextImageUrl !== null) setIsOptimisticallyDeleted(false);

      return;
    }
    if (!previewUrl || isLocallyProcessing) return;

    const retained = retainedPreviewRef.current;
    if (retained?.previewUrl === previewUrl) {
      if (retained.confirmedImageUrl === nextImageUrl) {
        if (retained.acceptNextImageUrlChange) {
          retainedPreviewRef.current = {
            ...retained,
            acceptNextImageUrlChange: false
          };
        }

        return;
      }
      if (retained.acceptNextImageUrlChange) {
        retainedPreviewRef.current = {
          ...retained,
          confirmedImageUrl: nextImageUrl,
          acceptNextImageUrlChange: false
        };

        return;
      }
    }

    retainedPreviewRef.current = null;
    setPreviewUrl(null);
  }, [
    isLocallyProcessing,
    isOptimisticallyDeleted,
    props.imageUrl,
    previewUrl
  ]);

  const handlePickFile = useCallback(() => {
    if (!isDisabled) inputRef.current?.click();
  }, [isDisabled]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isDisabled && (event.key === 'Enter' || event.key === ' ')) {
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

      const validationMessage = props.onValidate?.(file);
      if (validationMessage) {
        props.onError?.(new Error(validationMessage));
        event.target.value = '';

        return;
      }

      const imageUrlBeforeUpload = previousImageUrlRef.current ?? null;
      const nextPreviewUrl = URL.createObjectURL(file);
      retainedPreviewRef.current = null;
      setIsOptimisticallyDeleted(false);
      setPreviewUrl(nextPreviewUrl);
      setIsLocallyProcessing(true);

      const toastId = toast.loading(t('fileUpload.uploadingPhoto'), {
        duration: Number.POSITIVE_INFINITY
      });

      try {
        const uploadedImageUrl = await props.onUpload(file, nextPreviewUrl);
        const didImageUrlChangeDuringUpload =
          (previousImageUrlRef.current ?? null) !== imageUrlBeforeUpload;
        retainedPreviewRef.current = {
          previewUrl: nextPreviewUrl,
          confirmedImageUrl:
            typeof uploadedImageUrl === 'string' && uploadedImageUrl
              ? uploadedImageUrl
              : (previousImageUrlRef.current ?? null),
          acceptNextImageUrlChange: !didImageUrlChangeDuringUpload
        };
        toast.success(t('fileUpload.photoUploaded'), {
          id: toastId,
          duration: 4000
        });
      } catch {
        retainedPreviewRef.current = null;
        setPreviewUrl(null);
        toast.error(t('fileUpload.photoUploadFailed'), {
          id: toastId,
          duration: 4000
        });
      } finally {
        setIsLocallyProcessing(false);
        event.target.value = '';
      }
    },
    [isDisabled, props.onError, props.onUpload, props.onValidate, t]
  );

  const openDeleteDialog = useCallback(() => setIsDeleteDialogOpen(true), []);

  const closeDeleteDialog = useCallback(() => {
    if (!isDeleting) setIsDeleteDialogOpen(false);
  }, [isDeleting]);

  const handleConfirmDelete = useCallback(async () => {
    if (!props.onDelete) return;

    const wasOptimisticallyDeleted = isOptimisticallyDeleted;
    retainedPreviewRef.current = null;
    setPreviewUrl(null);
    setIsOptimisticallyDeleted(true);

    try {
      await props.onDelete();
      setIsDeleteDialogOpen(false);
    } catch (error) {
      setIsOptimisticallyDeleted(wasOptimisticallyDeleted);
      props.onError?.(error);
    }
  }, [isOptimisticallyDeleted, props.onDelete, props.onError]);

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
