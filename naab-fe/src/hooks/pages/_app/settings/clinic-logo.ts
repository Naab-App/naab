import { useCallback } from 'react';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/hooks/common/permissions';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import { useSettingsImagePicker } from '@/hooks/pages/_app/settings/settings-image-picker';

interface UseClinicLogoOptions {
  clinic: ClinicSettingsHook;
}

export function useClinicLogo(options: UseClinicLogoOptions) {
  const { t } = useTranslation();
  const { isPermissionsReady, isOwner } = usePermissions();
  const canUpload = isPermissionsReady && isOwner;
  const isUploadDisabled =
    !options.clinic.logoUpload.canUpload || !canUpload;
  const imagePicker = useSettingsImagePicker({ disabled: isUploadDisabled });

  const handleUploadError = useCallback((error: unknown) => {
    handleError(error);
  }, []);

  return {
    t,
    clinic: options.clinic,
    inputId: imagePicker.inputId,
    handlePickFile: imagePicker.handlePickFile,
    isUploadDisabled,
    displayName:
      options.clinic.clinicData.name || t('settings.clinic.noName'),
    handleUploadError
  };
}
