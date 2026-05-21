import { useId } from 'react';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { AvatarUpload } from '@/components/common/avatar-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/common/permissions';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';

interface ClinicLogoProps {
  clinic: ClinicSettingsHook;
}

export function ClinicLogo(props: ClinicLogoProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const { clinic } = props;
  const { isPermissionsReady, isOwner } = usePermissions();
  const canUpload = isPermissionsReady && isOwner;
  const isUploadDisabled = !clinic.logoUpload.canUpload || !canUpload;
  const handlePickFile = () => {
    if (isUploadDisabled) return;
    const element = document.getElementById(inputId);
    if (!(element instanceof HTMLInputElement)) return;
    element.click();
  };

  return (
    <div className="flex items-center gap-x-3 md:gap-x-4 py-2.5 md:py-4 border-b border-border-default">
      <AvatarUpload
        inputId={inputId}
        name={clinic.clinicData.name}
        imageUrl={clinic.clinicData.logo}
        avatarClassName="size-12 md:size-16"
        initialsClassName="text-lg md:text-xl font-semibold text-primary"
        actionLabel={t('settings.clinic.changeLogo')}
        accept={clinic.logoUpload.accept}
        disabled={isUploadDisabled}
        isUploading={clinic.logoUpload.isUploading}
        isDeleting={clinic.logoUpload.isDeleting}
        onValidate={clinic.logoUpload.validateFile}
        onUpload={clinic.logoUpload.uploadLogo}
        onDelete={clinic.logoUpload.deleteLogo}
        onError={(error) => handleError(error)}
      />
      <div className="flex flex-col">
        <TruncateText
          as="span"
          className="text-sm md:text-base font-medium text-text-primary"
        >
          {clinic.clinicData.name || t('settings.clinic.noName')}
        </TruncateText>
        <Button
          variant="link"
          size="link"
          className="text-primary text-xs md:text-sm p-0 h-auto"
          onClick={handlePickFile}
          disabled={isUploadDisabled}
        >
          {t('settings.clinic.changeLogo')}
        </Button>
      </div>
    </div>
  );
}
