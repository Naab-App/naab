import { useCallback, useMemo, useState } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import {
  uploadImageAsset,
  useImageUploadValidation
} from '@/hooks/common/image-upload-validation';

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

  const uploadAvatar = useCallback(
    async (file: File, _previewUrl: string) => {
      setIsUploading(true);
      try {
        return await uploadImageAsset({
          file,
          category: 'patient-photo',
          validateFile,
          generateUploadUrl: (args) =>
            generateUploadUrl.mutateAsync({
              ...args,
              patientId: props.patientId
            }),
          saveImage: (args) =>
            savePatientPhoto.mutateAsync({
              patientId: props.patientId,
              storageId: args.storageId
            }),
          getImageUrl: (result) => result.photoUrl
        });
      } finally {
        setIsUploading(false);
      }
    },
    [
      generateUploadUrl.mutateAsync,
      props.patientId,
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

  return useMemo(
    () => ({
      accept,
      uploadAvatar,
      deleteAvatar,
      validateFile,
      isUploading,
      isDeleting
    }),
    [accept, deleteAvatar, isDeleting, isUploading, uploadAvatar, validateFile]
  );
}
