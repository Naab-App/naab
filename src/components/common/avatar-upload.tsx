import { PencilSimpleIcon, UserIcon } from '@phosphor-icons/react';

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
}

export function AvatarUpload(props: AvatarUploadProps) {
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
  const label = props.disabledReason ?? actionLabel;

  return (
    <div className={cn('relative inline-flex', props.className)}>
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
      <div className="pointer-events-none absolute -bottom-1 -end-1 size-6 rounded-full bg-background-base border border-border-default flex items-center justify-center">
        <PencilSimpleIcon className="size-3.5 text-text-secondary" />
      </div>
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
