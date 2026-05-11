import { useCallback, useState } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { useTranslation } from 'react-i18next';
import {
  uploadImageAsset,
  useImageUploadValidation
} from './shared-image-upload';

interface ClinicLogoUploadPropsHook {
  clinicId: string;
}

export function useClinicLogoUpload(props: ClinicLogoUploadPropsHook) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const { accept, validateFile } = useImageUploadValidation({
    invalidTypeKey: 'settings.clinic.logo.invalidType',
    fileTooLargeKey: 'settings.clinic.logo.fileTooLarge'
  });
  const generateUploadUrl = uploadsHooks.useGenerateUploadUrl();
  const saveClinicLogo = uploadsHooks.useSaveClinicLogo();

  const uploadLogo = useCallback(
    async (file: File, _previewUrl: string) => {
      if (!props.clinicId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      try {
        return await uploadImageAsset({
          file,
          category: 'organization-logo',
          validateFile,
          generateUploadUrl: generateUploadUrl.mutateAsync,
          saveImage: saveClinicLogo.mutateAsync,
          getImageUrl: (result) => result.logoUrl
        });
      } finally {
        setIsUploading(false);
      }
    },
    [
      generateUploadUrl.mutateAsync,
      props.clinicId,
      saveClinicLogo.mutateAsync,
      t,
      validateFile
    ]
  );

  const canUpload = !!props.clinicId;

  return {
    accept,
    uploadLogo,
    validateFile,
    isUploading,
    canUpload
  };
}
