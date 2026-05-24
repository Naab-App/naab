import { AvatarUpload } from '@/components/common/avatar-upload';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';
import { useClinicLogo } from '@/hooks/pages/_app/settings/clinic-logo';

interface ClinicLogoProps {
  clinic: ClinicSettingsHook;
}

export function ClinicLogo(props: ClinicLogoProps) {
  const clinicLogo = useClinicLogo({ clinic: props.clinic });

  return (
    <div className="flex items-center gap-x-3 md:gap-x-4 py-2.5 md:py-4 border-b border-border-default">
      <AvatarUpload
        inputId={clinicLogo.inputId}
        name={clinicLogo.clinic.clinicData.name}
        imageUrl={clinicLogo.clinic.clinicData.logo}
        avatarClassName="size-12 md:size-16"
        initialsClassName="text-lg md:text-xl font-semibold text-primary"
        actionLabel={clinicLogo.t('settings.clinic.changeLogo')}
        accept={clinicLogo.clinic.logoUpload.accept}
        disabled={clinicLogo.isUploadDisabled}
        isUploading={clinicLogo.clinic.logoUpload.isUploading}
        isDeleting={clinicLogo.clinic.logoUpload.isDeleting}
        onValidate={clinicLogo.clinic.logoUpload.validateFile}
        onUpload={clinicLogo.clinic.logoUpload.uploadLogo}
        onDelete={clinicLogo.clinic.logoUpload.deleteLogo}
        onError={clinicLogo.handleUploadError}
      />
      <div className="flex flex-col">
        <TruncateText
          as="span"
          className="text-sm md:text-base font-medium text-text-primary"
        >
          {clinicLogo.displayName}
        </TruncateText>
        <Button
          variant="link"
          size="link"
          className="text-primary text-xs md:text-sm p-0 h-auto"
          onClick={clinicLogo.handlePickFile}
          disabled={clinicLogo.isUploadDisabled}
        >
          {clinicLogo.t('settings.clinic.changeLogo')}
        </Button>
      </div>
    </div>
  );
}
