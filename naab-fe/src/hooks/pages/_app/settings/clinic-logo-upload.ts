import { useCallback, useState } from 'react';
import { applyOptimisticClinicProfileUpdateToCache } from '@/lib/convex/cache-updates';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { accept, validateFile } = useImageUploadValidation({
    invalidTypeKey: 'settings.clinic.logo.invalidType',
    fileTooLargeKey: 'settings.clinic.logo.fileTooLarge'
  });
  const generateUploadUrl = uploadsHooks.useGenerateUploadUrl();
  const saveClinicLogo = uploadsHooks.useSaveClinicLogo();
  const removeClinicLogo = uploadsHooks.useRemoveClinicLogo();

  const uploadLogo = useCallback(
    async (file: File, previewUrl: string) => {
      if (!props.clinicId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      const optimisticUpdate = applyOptimisticClinicProfileUpdateToCache(
        queryClient,
        {
          id: props.clinicId,
          logo: previewUrl
        }
      );

      try {
        return await uploadImageAsset({
          file,
          category: 'organization-logo',
          validateFile,
          generateUploadUrl: generateUploadUrl.mutateAsync,
          saveImage: saveClinicLogo.mutateAsync,
          getImageUrl: (result) => result.logoUrl
        });
      } catch (error) {
        optimisticUpdate.rollback();
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    [
      generateUploadUrl.mutateAsync,
      props.clinicId,
      queryClient,
      saveClinicLogo.mutateAsync,
      t,
      validateFile
    ]
  );

  const canUpload = !!props.clinicId;

  const deleteLogo = useCallback(async () => {
    if (!props.clinicId) {
      throw new Error(t('errors.default'));
    }

    setIsDeleting(true);
    const snapshot = applyOptimisticClinicProfileUpdateToCache(queryClient, {
      id: props.clinicId,
      logo: null
    });

    try {
      await removeClinicLogo.mutateAsync({ clinicId: props.clinicId });
    } catch (error) {
      snapshot.rollback();
      throw error;
    } finally {
      setIsDeleting(false);
    }
  }, [props.clinicId, queryClient, removeClinicLogo.mutateAsync, t]);

  return {
    accept,
    uploadLogo,
    deleteLogo,
    validateFile,
    isUploading,
    isDeleting,
    canUpload
  };
}
