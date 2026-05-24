import { useCallback } from 'react';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/hooks/common/permissions';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { useSettingsImagePicker } from '@/hooks/pages/_app/settings/settings-image-picker';

interface UseProfileAvatarOptions {
  profile: ProfileHook;
}

export function useProfileAvatar(options: UseProfileAvatarOptions) {
  const { t } = useTranslation();
  const { dentistColor, isPermissionsReady } = usePermissions();
  const canUpload = isPermissionsReady;
  const isUploadDisabled =
    !options.profile.avatarUpload.canUpload || !canUpload;
  const imagePicker = useSettingsImagePicker({ disabled: isUploadDisabled });

  const handleUploadError = useCallback((error: unknown) => {
    handleError(error);
  }, []);

  return {
    t,
    profile: options.profile,
    dentistColor,
    inputId: imagePicker.inputId,
    handlePickFile: imagePicker.handlePickFile,
    isUploadDisabled,
    displayName:
      options.profile.profileData.name || t('settings.profile.noName'),
    handleUploadError
  };
}
