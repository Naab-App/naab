import { memo } from 'react';
import { UserIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { UploadOverlay } from '@/components/common/upload-overlay/upload-overlay';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import { IconButton } from '@/components/ui/icon-button';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useAvatarUpload } from '@/hooks/common/avatar-upload';
import {
  markImageSrcLoaded,
  useCachedImageSrc
} from '@/hooks/common/use-cached-image-src';
import { usePermissions } from '@/hooks/common/use-permissions';
import { cn } from '@/utils/common/cn';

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
  triggerViaLabel?: boolean;
}

export const AvatarUpload = memo(function AvatarUpload(
  props: AvatarUploadProps
) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const canUpload = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canDelete = hasPermission(PERMISSIONS.UPLOADS_DELETE);
  const isUploadDisabled = !canUpload;

  const avatarUpload = useAvatarUpload({
    name: props.name,
    imageUrl: props.imageUrl,
    disabled: props.disabled || isUploadDisabled,
    isUploading: props.isUploading,
    isDeleting: props.isDeleting,
    onValidate: props.onValidate,
    onUpload: props.onUpload,
    onError: props.onError,
    onDelete: props.onDelete
  });
  const actionLabel = props.actionLabel ?? 'Change photo';
  const accept = props.accept ?? 'image/*';
  const isUploading = props.isUploading ?? false;
  const isUploadInProgress = avatarUpload.isLocallyProcessing || isUploading;
  const currentImageSrc = useCachedImageSrc(avatarUpload.currentImage, {
    keepPreviousWhileLoading: true
  });
  const triggerViaLabel = props.triggerViaLabel === true;

  return (
    <div className={cn('group relative inline-flex', props.className)}>
      <div
        className={cn(
          'relative aspect-square shrink-0 rounded-full overflow-hidden flex items-center justify-center',
          props.avatarClassName,
          avatarUpload.isDisabled
            ? 'cursor-not-allowed opacity-70'
            : !triggerViaLabel && 'cursor-pointer'
        )}
        {...(triggerViaLabel
          ? {}
          : {
              role: 'button' as const,
              tabIndex: avatarUpload.isDisabled ? -1 : 0,
              'aria-label': actionLabel,
              'aria-disabled': avatarUpload.isDisabled,
              onClick: avatarUpload.handlePickFile,
              onKeyDown: avatarUpload.handleKeyDown
            })}
      >
        <div
          className={cn(
            'size-full transition-opacity duration-200',
            isUploadInProgress && 'opacity-40'
          )}
        >
          {currentImageSrc ? (
            <img
              src={currentImageSrc}
              alt={props.name}
              loading="eager"
              className={cn(
                'aspect-square size-full min-w-0 min-h-0 rounded-full object-cover',
                props.imageClassName
              )}
              onLoad={() => {
                markImageSrcLoaded(currentImageSrc);
              }}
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
        </div>
        <UploadOverlay
          isVisible={isUploadInProgress}
          spinnerSize="xxs"
          className="rounded-full"
        />
      </div>
      {avatarUpload.currentImage &&
        props.onDelete &&
        !isUploadInProgress &&
        canDelete && (
          <IconButton
            variant="ghost"
            size="equal"
            roundness="full"
            className="absolute -top-1 -end-1 size-6 bg-red-50 border border-red-200 shadow-sm opacity-100 2xl:opacity-0 2xl:pointer-events-none 2xl:group-hover:opacity-100 2xl:group-hover:pointer-events-auto hover:bg-red-100 transition-all duration-200 z-10 p-[5px]"
            onClick={(e) => {
              e.stopPropagation();
              avatarUpload.openDeleteDialog();
            }}
            icon={<XIcon className="size-4 text-error" weight="bold" />}
            tooltip={t('common.tooltips.deletePhoto')}
          />
        )}
      <DeleteConfirmationDialog
        open={avatarUpload.isDeleteDialogOpen}
        onOpenChange={(open) => !open && avatarUpload.closeDeleteDialog()}
        title={t('common.deletePhotoDialog.title')}
        description={t('common.deletePhotoDialog.description')}
        isLoading={avatarUpload.isDeleting}
        showCloseButton={!avatarUpload.isDeleting}
        cancelLabel={t('common.deletePhotoDialog.cancelButton')}
        confirmLabel={t('common.deletePhotoDialog.confirmButton')}
        onConfirm={avatarUpload.handleConfirmDelete}
      />
      <input
        ref={avatarUpload.inputRef}
        id={props.inputId}
        type="file"
        accept={accept}
        disabled={avatarUpload.isDisabled}
        className="sr-only"
        onChange={avatarUpload.handleFileChange}
      />
    </div>
  );
});
