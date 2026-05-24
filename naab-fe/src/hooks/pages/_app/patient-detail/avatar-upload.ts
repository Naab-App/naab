import { useCallback, useState } from 'react';
import {
  hooks as uploadsHooks,
  type GenerateUploadUrlRequest
} from '@/lib/convex/data/uploads';
import {
  uploadImageAsset,
  useImageUploadValidation
} from '@/hooks/pages/_app/settings/shared-image-upload';

interface PatientAvatarUploadPropsHook {
  patientId: string;
}

export function usePatientAvatarUpload(props: PatientAvatarUploadPropsHook) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { accept, validateFile } = useImageUploadValidation({
    invalidTypeKey: 'patientDetail.avatar.invalidType',
    fileTooLargeKey: 'patientDetail.avatar.fileTooLarge'
  });
  const generateUploadUrl = uploadsHooks.useGenerateUploadUrl();
  const savePatientPhoto = uploadsHooks.useSavePatientPhoto();
  const removePatientPhoto = uploadsHooks.useRemovePatientPhoto();

  const requestGenerateUploadUrl = useCallback(
    (args: Pick<GenerateUploadUrlRequest, 'category' | 'contentType'>) =>
      generateUploadUrl.mutateAsync({
        ...args,
        patientId: props.patientId
      }),
    [generateUploadUrl.mutateAsync, props.patientId]
  );

  const uploadAvatar = useCallback(
    async (file: File, _previewUrl: string) => {
      setIsUploading(true);
      try {
        return await uploadImageAsset({
          file,
          category: 'patient-photo',
          validateFile,
          generateUploadUrl: requestGenerateUploadUrl,
          saveImage: ({ storageId }) =>
            savePatientPhoto.mutateAsync({
              patientId: props.patientId,
              storageId
            }),
          getImageUrl: (result) => result.photoUrl
        });
      } finally {
        setIsUploading(false);
      }
    },
    [
      props.patientId,
      requestGenerateUploadUrl,
      savePatientPhoto.mutateAsync,
      validateFile
    ]
  );

  const deleteAvatar = useCallback(async () => {
    setIsDeleting(true);
    try {
      await removePatientPhoto.mutateAsync({ patientId: props.patientId });
    } finally {
      setIsDeleting(false);
    }
  }, [props.patientId, removePatientPhoto.mutateAsync]);

  return {
    accept,
    uploadAvatar,
    deleteAvatar,
    validateFile,
    isUploading,
    isDeleting
  };
}
