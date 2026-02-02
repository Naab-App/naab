import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface UseAvatarUploadOptions {
  name: string;
  imageUrl?: string | null;
  disabled?: boolean;
  isUploading?: boolean;
  isDeleting?: boolean;
  onValidate?: (file: File) => string | null;
  onUpload: (file: File, previewUrl: string) => Promise<void>;
  onError?: (error: unknown) => void;
  onDelete?: () => Promise<void> | void;
}

export type AvatarUploadHook = ReturnType<typeof useAvatarUpload>;

export function useAvatarUpload(options: UseAvatarUploadOptions) {
  const {
    name,
    imageUrl,
    disabled: disabledProp,
    isUploading: isUploadingProp,
    isDeleting: isDeletingProp,
    onValidate,
    onUpload,
    onError,
    onDelete
  } = options;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const previousImageUrlRef = useRef(imageUrl);

  const disabled = disabledProp ?? false;
  const isUploading = isUploadingProp ?? false;
  const isDeleting = isDeletingProp ?? false;
  const isDisabled = disabled || isUploading;
  const currentImage = previewUrl ?? imageUrl ?? null;

  const initials = useMemo(() => {
    if (!name) return '';
    return name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [name]);

  useEffect(() => {
    if (previousImageUrlRef.current !== imageUrl) {
      previousImageUrlRef.current = imageUrl;
      if (previewUrl) {
        setPreviewUrl(null);
      }
    }
  }, [imageUrl, previewUrl]);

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

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isDisabled) {
        event.target.value = '';
        return;
      }
      const file = event.target.files?.[0];
      if (!file) return;

      if (onValidate) {
        const validationMessage = onValidate(file);
        if (validationMessage) {
          onError?.(new Error(validationMessage));
          event.target.value = '';
          return;
        }
      }

      const nextPreviewUrl = URL.createObjectURL(file);
      setPreviewUrl(nextPreviewUrl);

      try {
        await onUpload(file, nextPreviewUrl);
      } catch (error) {
        setPreviewUrl(null);
        onError?.(error);
      } finally {
        event.target.value = '';
      }
    },
    [isDisabled, onValidate, onError, onUpload]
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
    try {
      await onDelete?.();
      setIsDeleteDialogOpen(false);
    } catch {
      void 0;
    }
  }, [onDelete]);

  return {
    inputRef,
    isDisabled,
    isDeleting,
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
