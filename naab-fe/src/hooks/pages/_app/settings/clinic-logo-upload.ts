import { useCallback } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { applyOptimisticClinicProfileUpdateToCache } from '@/lib/convex/optimistics';
import { useQueryClient } from '@tanstack/react-query';
import { useManagedImageUpload } from './shared-image-upload';

interface ClinicLogoUploadPropsHook {
  clinicId: string;
}

export function useClinicLogoUpload(props: ClinicLogoUploadPropsHook) {
  const queryClient = useQueryClient();
  const saveClinicLogo = uploadsHooks.useSaveClinicLogo();
  const removeClinicLogo = uploadsHooks.useRemoveClinicLogo();

  const getUploadOptimistic = useCallback(
    (previewUrl: string) =>
      applyOptimisticClinicProfileUpdateToCache(queryClient, {
        id: props.clinicId,
        logo: previewUrl
      }),
    [props.clinicId, queryClient]
  );

  const getDeleteOptimistic = useCallback(
    () =>
      applyOptimisticClinicProfileUpdateToCache(queryClient, {
        id: props.clinicId,
        logo: null
      }),
    [props.clinicId, queryClient]
  );

  const imageUpload = useManagedImageUpload({
    entityId: props.clinicId,
    category: 'organization-logo',
    validationKeys: {
      invalidTypeKey: 'settings.clinic.logo.invalidType',
      fileTooLargeKey: 'settings.clinic.logo.fileTooLarge'
    },
    getUploadOptimistic,
    getDeleteOptimistic,
    saveImage: saveClinicLogo.mutateAsync,
    removeImage: () =>
      removeClinicLogo.mutateAsync({ clinicId: props.clinicId }),
    getImageUrl: (result) => result.logoUrl
  });

  return {
    accept: imageUpload.accept,
    uploadLogo: imageUpload.upload,
    deleteLogo: imageUpload.deleteImage,
    validateFile: imageUpload.validateFile,
    isUploading: imageUpload.isUploading,
    isDeleting: imageUpload.isDeleting,
    canUpload: imageUpload.canUpload
  };
}
