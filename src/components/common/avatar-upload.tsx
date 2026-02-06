import { TrashIcon, UserIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Button } from '@/components/ui/button';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useAvatarUpload } from '@/hooks/common/avatar-upload';
import { cn } from '@/utils/common';

const OVERLAY_TRANSITION = { duration: 0.3, ease: 'easeOut' } as const;

const SPINNER_TRANSITION = {
  type: 'spring',
  stiffness: 300,
  damping: 22,
  mass: 0.8
} as const;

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
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canUpload = hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const canDelete = hasPermission(PERMISSIONS.UPLOADS_DELETE);
  const isUploadDisabled = !canUpload;
  const isUploadPermissionDenied = isPermissionsReady && !canUpload;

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
  const label = isUploadPermissionDenied
    ? t('errors.permissionDenied')
    : (props.disabledReason ?? actionLabel);

  return (
    <div className={cn('group relative inline-flex', props.className)}>
      <div
        className={cn(
          'relative rounded-full overflow-hidden flex items-center justify-center',
          props.avatarClassName,
          avatarUpload.isDisabled
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer'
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
        <AnimatePresence>
          {isUploading && (
            <motion.div
              key="upload-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={OVERLAY_TRANSITION}
              className="absolute inset-0 flex items-center justify-center bg-background-base/70 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.5, opacity: 0, filter: 'blur(4px)' }}
                animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
                exit={{ scale: 0.5, opacity: 0, filter: 'blur(4px)' }}
                transition={SPINNER_TRANSITION}
              >
                <LoadingSpinner size="xs" color="default" removePadding />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {avatarUpload.currentImage &&
        props.onDelete &&
        !isUploading &&
        canDelete && (
          <Button
            variant="ghost"
            size="equal"
            roundness="full"
            className="absolute -top-1 -start-1 size-6 bg-red-50 border border-red-200 shadow-sm opacity-0 group-hover:opacity-100 hover:bg-red-100 transition-all duration-200 z-10"
            onClick={(e) => {
              e.stopPropagation();
              avatarUpload.openDeleteDialog();
            }}
            aria-label="Delete photo"
          >
            <XIcon className="size-3.5 text-error" weight="bold" />
          </Button>
        )}
      <DialogWrapper
        open={avatarUpload.isDeleteDialogOpen}
        onOpenChange={(open) => !open && avatarUpload.closeDeleteDialog()}
        title={t('common.deletePhotoDialog.title')}
        description={t('common.deletePhotoDialog.description')}
        icon={TrashIcon}
        isLoading={avatarUpload.isDeleting}
        showCloseButton={!avatarUpload.isDeleting}
        cancelLabel={t('common.deletePhotoDialog.cancelButton')}
        confirmLabel={t('common.deletePhotoDialog.confirmButton')}
        confirmVariant="destructive"
        onConfirm={avatarUpload.handleConfirmDelete}
      >
        {null}
      </DialogWrapper>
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
}
