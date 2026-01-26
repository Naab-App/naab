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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const previousImageUrlRef = useRef(options.imageUrl);

  const disabled = options.disabled ?? false;
  const isUploading = options.isUploading ?? false;
  const isDeleting = options.isDeleting ?? false;
  const isDisabled = disabled || isUploading;
  const currentImage = previewUrl ?? options.imageUrl ?? null;

  const initials = useMemo(() => {
    if (!options.name) return '';
    return options.name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [options.name]);

  useEffect(() => {
    if (previousImageUrlRef.current !== options.imageUrl) {
      previousImageUrlRef.current = options.imageUrl;
      if (previewUrl) {
        setPreviewUrl(null);
      }
    }
  }, [options.imageUrl, previewUrl]);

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
      const file = event.target.files?.[0];
      if (!file) return;

      if (options.onValidate) {
        const validationMessage = options.onValidate(file);
        if (validationMessage) {
          options.onError?.(new Error(validationMessage));
          event.target.value = '';
          return;
        }
      }

      const nextPreviewUrl = URL.createObjectURL(file);
      setPreviewUrl(nextPreviewUrl);

      try {
        await options.onUpload(file, nextPreviewUrl);
      } catch (error) {
        setPreviewUrl(null);
        options.onError?.(error);
      } finally {
        event.target.value = '';
      }
    },
    [options.onValidate, options.onError, options.onUpload]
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
      await options.onDelete?.();
      setIsDeleteDialogOpen(false);
    } catch {
      // Error handling is done by the parent via onError
    }
  }, [options.onDelete]);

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
