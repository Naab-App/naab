import { memo } from 'react';
import { UserIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { UploadOverlay } from '@/components/common/upload-overlay';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';
import { IconButton } from '@/components/ui/icon-button';
import { useAvatarUpload } from '@/hooks/common/avatar-upload';
import {
  markImageSrcLoaded,
  useCachedImageSrc
} from '@/hooks/common/cached-image-src';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { getContrastForeground } from '@/utils/common/apply-preferences';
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
  color?: string | null;
  actionLabel?: string;
  accept?: string;
  disabled?: boolean;
  disabledReason?: string;
  isUploading?: boolean;
  onValidate?: (file: File) => string | null;
  onUpload: (
    file: File,
    previewUrl: string
  ) => Promise<string | null | undefined | void>;
  onError?: (error: unknown) => void;
  onDelete?: () => Promise<void> | void;
  isDeleting?: boolean;
  triggerViaLabel?: boolean;
}

export const AvatarUpload = memo(function AvatarUpload(
  props: AvatarUploadProps
) {
  const { t } = useTranslation();
  const touchScreen = useTouchScreen();
  const avatarUpload = useAvatarUpload({
    name: props.name,
    imageUrl: props.imageUrl,
    disabled: props.disabled,
    isUploading: props.isUploading,
    isDeleting: props.isDeleting,
    onValidate: props.onValidate,
    onUpload: props.onUpload,
    onError: props.onError,
    onDelete: props.onDelete
  });
  const currentImageSrc = useCachedImageSrc(avatarUpload.currentImage, {
    keepPreviousWhileLoading: true
  });
  const triggerViaLabel = Boolean(props.triggerViaLabel);
  const avatarColor = props.color?.trim() || undefined;
  const avatarForeground = avatarColor
    ? getContrastForeground(avatarColor)
    : undefined;
  const avatarColorStyle = avatarColor
    ? { backgroundColor: avatarColor, color: avatarForeground }
    : undefined;
  const isUploadInProgress =
    avatarUpload.isLocallyProcessing || (props.isUploading ?? false);
  const showDeleteButton =
    Boolean(avatarUpload.currentImage) &&
    Boolean(props.onDelete) &&
    !avatarUpload.isDisabled &&
    !isUploadInProgress;
  const pickerProps = triggerViaLabel
    ? {}
    : {
        role: 'button' as const,
        tabIndex: avatarUpload.isDisabled ? -1 : 0,
        onClick: avatarUpload.handlePickFile,
        onKeyDown: avatarUpload.handleKeyDown
      };

  return (
    <div
      className={cn(
        'group relative flex w-fit align-top leading-none',
        props.className
      )}
    >
      <div
        className={cn(
          'relative aspect-square shrink-0 rounded-full overflow-hidden flex items-center justify-center',
          props.avatarClassName,
          avatarUpload.isDisabled
            ? 'cursor-not-allowed opacity-70'
            : !triggerViaLabel && 'cursor-pointer'
        )}
        style={avatarColorStyle}
        {...pickerProps}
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
                'block aspect-square size-full min-w-0 min-h-0 rounded-full object-cover',
                props.imageClassName
              )}
              onLoad={() => markImageSrcLoaded(currentImageSrc)}
            />
          ) : (
            <div
              className={cn(
                'size-full flex items-center justify-center bg-primary/10',
                props.fallbackClassName
              )}
              style={avatarColorStyle}
            >
              {avatarUpload.initials ? (
                <span
                  className={cn(
                    'text-xl font-semibold',
                    avatarColor ? 'text-inherit' : 'text-primary',
                    props.initialsClassName
                  )}
                >
                  {avatarUpload.initials}
                </span>
              ) : (
                <UserIcon
                  className={cn(
                    'size-8',
                    avatarColor ? 'text-inherit' : 'text-primary'
                  )}
                  weight="duotone"
                />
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
      {showDeleteButton && (
        <IconButton
          variant="ghost"
          size="equal"
          roundness="full"
          className={cn(
            'absolute -top-1 -end-1 size-6 bg-red-50 border border-red-200 shadow-sm hover:bg-red-100 transition-all duration-200 z-10 p-[5px]',
            touchScreen.hasTouchCapability
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
          )}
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
        accept={props.accept ?? 'image/*'}
        disabled={avatarUpload.isDisabled}
        className="sr-only"
        onChange={avatarUpload.handleFileChange}
      />
    </div>
  );
});
