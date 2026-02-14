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

function isBlobUrl(url: string | null | undefined): url is string {
  return typeof url === 'string' && url.startsWith('blob:');
}

export function useAvatarUpload(options: UseAvatarUploadOptions) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLocallyProcessing, setIsLocallyProcessing] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const previousImageUrlRef = useRef(options.imageUrl);
  const blobUrlRef = useRef<string | null>(null);

  const disabled = options.disabled ?? false;
  const isUploading = options.isUploading ?? false;
  const isDeleting = options.isDeleting ?? false;
  const isDisabled = disabled || isUploading || isLocallyProcessing;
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

      if (options.onValidate) {
        const validationMessage = options.onValidate(file);
        if (validationMessage) {
          options.onError?.(new Error(validationMessage));
          event.target.value = '';

          return;
        }
      }

      revokePreviousBlob();
      const nextPreviewUrl = URL.createObjectURL(file);
      blobUrlRef.current = nextPreviewUrl;
      setPreviewUrl(nextPreviewUrl);
      setIsLocallyProcessing(true);

      try {
        await options.onUpload(file, nextPreviewUrl);
        blobUrlRef.current = null;
        URL.revokeObjectURL(nextPreviewUrl);
      } catch (error) {
        setPreviewUrl(null);
        blobUrlRef.current = null;
        URL.revokeObjectURL(nextPreviewUrl);
        options.onError?.(error);
      } finally {
        setIsLocallyProcessing(false);
        event.target.value = '';
      }
    },
    [isDisabled, options, revokePreviousBlob]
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
      void 0;
    }
  }, [options]);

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
