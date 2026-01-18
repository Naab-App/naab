import { useState } from 'react';
import { TrashIcon, UserIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useAvatarUpload } from '@/hooks/common/avatar-upload';
import { cn } from '@/utils/common';

interface AvatarUploadProps {
  name: string;
  imageUrl?: string | null;
  inputId?: string;
  className?: string;
  avatarClassName?: string;
  imageClassName?: string;
  fallbackClassName?: string;
  initialsClassName?: string;
  actionLabel?: string;
  accept?: string;
  disabled?: boolean;
  disabledReason?: string;
  isUploading?: boolean;
  onValidate?: (file: File) => string | null;
  onUpload: (file: File, previewUrl: string) => Promise<void>;
  onError?: (error: unknown) => void;
  onDelete?: () => Promise<void> | void;
  isDeleting?: boolean;
}

export function AvatarUpload(props: AvatarUploadProps) {
  const { t } = useTranslation();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const avatarUpload = useAvatarUpload({
    name: props.name,
    imageUrl: props.imageUrl,
    disabled: props.disabled,
    isUploading: props.isUploading,
    onValidate: props.onValidate,
    onUpload: props.onUpload,
    onError: props.onError
  });
  const actionLabel = props.actionLabel ?? 'Change photo';
  const accept = props.accept ?? 'image/*';
  const isUploading = props.isUploading ?? false;
  const isDeleting = props.isDeleting ?? false;
  const label = props.disabledReason ?? actionLabel;
  const openDeleteDialog = () => setIsDeleteDialogOpen(true);
  const closeDeleteDialog = () => {
    if (!isDeleting) {
      setIsDeleteDialogOpen(false);
    }
  };
  const handleConfirmDelete = async () => {
    try {
      await props.onDelete?.();
      setIsDeleteDialogOpen(false);
    } catch {
      // Error handling is done by the parent via onError
    }
  };

  return (
    <div className={cn('group relative inline-flex', props.className)}>
      <div
        className={cn(
          'relative rounded-full overflow-hidden flex items-center justify-center',
          props.avatarClassName,
          avatarUpload.isDisabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
        )}
        role="button"
        tabIndex={avatarUpload.isDisabled ? -1 : 0}
        aria-label={actionLabel}
        aria-disabled={avatarUpload.isDisabled}
        title={label}
        onClick={avatarUpload.handlePickFile}
        onKeyDown={avatarUpload.handleKeyDown}
      >
        {avatarUpload.currentImage ? (
          <img
            src={avatarUpload.currentImage}
            alt={props.name}
            className={cn('size-full object-cover', props.imageClassName)}
          />
        ) : (
          <div
            className={cn(
              'size-full flex items-center justify-center bg-primary/10',
              props.fallbackClassName
            )}
          >
            {avatarUpload.initials ? (
              <span
                className={cn(
                  'text-xl font-semibold text-primary',
                  props.initialsClassName
                )}
              >
                {avatarUpload.initials}
              </span>
            ) : (
              <UserIcon className="size-8 text-primary" weight="duotone" />
            )}
          </div>
        )}
        {isUploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background-base/70 backdrop-blur-sm">
            <LoadingSpinner size="xs" color="default" removePadding />
          </div>
        )}
      </div>
      {avatarUpload.currentImage && props.onDelete && !isUploading && (
        <button
          type="button"
          className="absolute -top-1 -start-1 size-5 rounded-full bg-red-50 border border-red-200 shadow-sm flex items-center justify-center invisible group-hover:visible hover:bg-red-100 transition-colors z-10 cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            openDeleteDialog();
          }}
          aria-label="Delete photo"
        >
          <XIcon className="size-3 text-error" weight="bold" />
        </button>
      )}
      <DialogWrapper
        open={isDeleteDialogOpen}
        onOpenChange={(open) => !open && closeDeleteDialog()}
        title={t('common.deletePhotoDialog.title')}
        description={t('common.deletePhotoDialog.description')}
        icon={TrashIcon}
        isLoading={isDeleting}
        showCloseButton={!isDeleting}
        cancelLabel={t('common.deletePhotoDialog.cancelButton')}
        confirmLabel={t('common.deletePhotoDialog.confirmButton')}
        onConfirm={handleConfirmDelete}
      >
        {null}
      </DialogWrapper>
      <input
        ref={avatarUpload.inputRef}
        id={props.inputId}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={avatarUpload.handleFileChange}
      />
    </div>
  );
}
