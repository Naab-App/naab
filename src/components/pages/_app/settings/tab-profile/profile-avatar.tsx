import { memo, useCallback, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { AvatarUpload } from '@/components/common/avatar-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { handleApiError } from '@/utils/common/handle-api-error';

interface ProfileAvatarProps {
  profile: ProfileHook;
}

export const ProfileAvatar = memo(function ProfileAvatar(
  props: ProfileAvatarProps
) {
  const { t } = useTranslation();
  const inputId = useId();
  const { profile } = props;
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canUpload =
    isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_CREATE);
  const isUploadDisabled = !profile.avatarUpload.canUpload || !canUpload;

  const handlePickFile = useCallback(() => {
    if (isUploadDisabled) return;
    const element = document.getElementById(inputId);
    if (!(element instanceof HTMLInputElement)) return;
    element.click();
  }, [isUploadDisabled, inputId]);

  const handleError = useCallback((error: unknown) => {
    handleApiError(error);
  }, []);

  return (
    <div className="flex min-w-0 items-center gap-x-3 md:gap-x-4 py-2.5 md:py-4 border-b border-border-default overflow-hidden">
      <AvatarUpload
        inputId={inputId}
        name={profile.profileData.name}
        imageUrl={profile.profileData.image}
        className="shrink-0"
        avatarClassName="size-12 md:size-16"
        initialsClassName="text-lg md:text-xl font-semibold text-primary"
        actionLabel={t('settings.profile.changePhoto')}
        accept={profile.avatarUpload.accept}
        disabled={isUploadDisabled}
        isUploading={profile.avatarUpload.isUploading}
        isDeleting={profile.avatarUpload.isDeleting}
        onValidate={profile.avatarUpload.validateFile}
        onUpload={profile.avatarUpload.uploadAvatar}
        onDelete={profile.avatarUpload.deleteAvatar}
        onError={handleError}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TruncateText
          as="span"
          className="text-sm md:text-base font-medium text-text-primary w-full min-w-0 max-w-full"
        >
          {profile.profileData.name || t('settings.profile.noName')}
        </TruncateText>
        <Button
          variant="link"
          size="link"
          className="text-primary text-xs md:text-sm p-0 h-auto"
          onClick={handlePickFile}
          disabled={isUploadDisabled}
        >
          {t('settings.profile.changePhoto')}
        </Button>
      </div>
    </div>
  );
});
