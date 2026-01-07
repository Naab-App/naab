import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { AvatarUpload } from '@/components/common';
import { Button } from '@/components/ui/button';
import type { UserAvatarUploadHook } from '@/hooks/pages/_app/settings/avatar-upload';
import { handleApiError } from '@/utils/common/handle-api-error';

interface ProfileAvatarProps {
  image: string | null;
  name: string;
  avatarUpload: UserAvatarUploadHook;
}

interface ProfileAvatarComponentProps {
  props: ProfileAvatarProps;
}

export function ProfileAvatar(props: ProfileAvatarComponentProps) {
  const avatarProps = props.props;
  const { t } = useTranslation();
  const inputId = useId();

  const isUploadDisabled = !avatarProps.avatarUpload.canUpload;
  const handlePickFile = () => {
    if (isUploadDisabled) return;

    const element = document.getElementById(inputId);
    if (!(element instanceof HTMLInputElement)) return;

    element.click();
  };

  return (
    <div className="flex items-center gap-x-4 py-4 border-b border-border-default">
      <AvatarUpload
        inputId={inputId}
        name={avatarProps.name}
        imageUrl={avatarProps.image}
        avatarClassName="size-16"
        initialsClassName="text-xl font-semibold text-primary"
        actionLabel={t('settings.profile.changePhoto')}
        accept={avatarProps.avatarUpload.accept}
        disabled={isUploadDisabled}
        disabledReason={avatarProps.avatarUpload.disabledReason}
        isUploading={avatarProps.avatarUpload.isUploading}
        onValidate={avatarProps.avatarUpload.validateFile}
        onUpload={avatarProps.avatarUpload.uploadAvatar}
        onError={(error) =>
          handleApiError(error, t('settings.profile.avatar.uploadFailed'))
        }
      />
      <div className="flex flex-col">
        <span className="text-base font-medium text-text-primary">
          {avatarProps.name || t('settings.profile.noName')}
        </span>
        <Button
          variant="link"
          size="link"
          className="text-primary text-sm p-0 h-auto"
          onClick={handlePickFile}
          disabled={isUploadDisabled}
        >
          {t('settings.profile.changePhoto')}
        </Button>
      </div>
    </div>
  );
}
