import { AvatarUpload } from '@/components/common/avatar-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { useProfileAvatar } from '@/hooks/pages/_app/settings/profile-avatar';

interface ProfileAvatarProps {
  profile: ProfileHook;
}

export function ProfileAvatar(props: ProfileAvatarProps) {
  const profileAvatar = useProfileAvatar({ profile: props.profile });

  return (
    <div className="flex min-w-0 items-center gap-x-3 md:gap-x-4 py-2.5 md:py-4 border-b border-border-default overflow-hidden">
      <AvatarUpload
        inputId={profileAvatar.inputId}
        name={profileAvatar.profile.profileData.name}
        imageUrl={profileAvatar.profile.profileData.image}
        className="shrink-0"
        avatarClassName="size-12 md:size-16"
        initialsClassName="text-lg md:text-xl font-semibold text-primary"
        color={profileAvatar.dentistColor}
        actionLabel={profileAvatar.t('settings.profile.changePhoto')}
        accept={profileAvatar.profile.avatarUpload.accept}
        disabled={profileAvatar.isUploadDisabled}
        isUploading={profileAvatar.profile.avatarUpload.isUploading}
        isDeleting={profileAvatar.profile.avatarUpload.isDeleting}
        onValidate={profileAvatar.profile.avatarUpload.validateFile}
        onUpload={profileAvatar.profile.avatarUpload.uploadAvatar}
        onDelete={profileAvatar.profile.avatarUpload.deleteAvatar}
        onError={profileAvatar.handleUploadError}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TruncateText
          as="span"
          className="text-sm md:text-base font-medium text-text-primary w-fit min-w-0"
        >
          {profileAvatar.displayName}
        </TruncateText>
        <Button
          variant="link"
          size="link"
          className="text-primary text-xs md:text-sm p-0 h-auto"
          onClick={profileAvatar.handlePickFile}
          disabled={profileAvatar.isUploadDisabled}
        >
          {profileAvatar.t('settings.profile.changePhoto')}
        </Button>
      </div>
    </div>
  );
}
