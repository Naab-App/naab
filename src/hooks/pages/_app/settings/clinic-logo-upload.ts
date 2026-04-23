import { useCallback, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/convex-react-bindings';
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
  const generateUploadUrl = useMutation(convexApi.uploads.generateUploadUrl);
  const saveClinicLogo = useMutation(convexApi.uploads.saveClinicLogo);

  const uploadLogo = useCallback(
    async (file: File, _previewUrl: string) => {
      if (!props.clinicId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      try {
        await uploadImageAsset({
          file,
          category: 'organization-logo',
          validateFile,
          generateUploadUrl,
          saveImage: saveClinicLogo,
          getImageUrl: (result) => result.logoUrl
        });
      } finally {
        setIsUploading(false);
      }
    },
    [generateUploadUrl, props.clinicId, saveClinicLogo, t, validateFile]
  );

  const canUpload = Boolean(props.clinicId);

  return {
    accept,
    uploadLogo,
    validateFile,
    isUploading,
    canUpload
  };
}
