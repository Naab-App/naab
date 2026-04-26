import { useCallback, useMemo, useState } from 'react';
import { uploadFileToConvexStorage } from '@/lib/convex/storage';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { useTranslation } from 'react-i18next';

const FALLBACK_MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const FALLBACK_ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];

interface PatientAvatarUploadPropsHook {
  patientId: string;
  currentPhotoUrl?: string | null;
}

export function usePatientAvatarUpload(props: PatientAvatarUploadPropsHook) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const uploadConfig = uploadsHooks.useUploadConfig();
  const generateUploadUrl = uploadsHooks.useGenerateUploadUrl();
  const savePatientPhoto = uploadsHooks.useSavePatientPhoto();
  const removePatientPhoto = uploadsHooks.useRemovePatientPhoto();

  const allowedTypes =
    uploadConfig.data?.allowedImageTypes ?? FALLBACK_ALLOWED_IMAGE_TYPES;
  const maxImageSize =
    uploadConfig.data?.maxImageSize ?? FALLBACK_MAX_IMAGE_SIZE;

  const formatMaxSize = useCallback((bytes: number) => {
    const sizeMb = bytes / 1024 / 1024;

    return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
  }, []);

  const validateFile = useCallback(
    (file: File) => {
      if (
        !file.type ||
        !(allowedTypes as readonly string[]).includes(file.type)
      ) {
        return t('patientDetail.avatar.invalidType', {
          types: [...allowedTypes].join(', ')
        });
      }

      if (file.size > maxImageSize) {
        return t('patientDetail.avatar.fileTooLarge', {
          size: formatMaxSize(maxImageSize)
        });
      }

      return null;
    },
    [allowedTypes, formatMaxSize, maxImageSize, t]
  );

  const uploadAvatar = useCallback(
    async (file: File, _previewUrl: string) => {
      const validationMessage = validateFile(file);
      if (validationMessage) {
        throw new Error(validationMessage);
      }

      setIsUploading(true);
      try {
        const { uploadUrl } = await generateUploadUrl.mutateAsync({
          category: 'patient-photo'
        });
        const storageId = await uploadFileToConvexStorage(
          uploadUrl,
          file,
          file.type || 'application/octet-stream'
        );
        await savePatientPhoto.mutateAsync({
          patientId: props.patientId,
          storageId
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

  const accept = useMemo(() => [...allowedTypes].join(','), [allowedTypes]);

  return {
    accept,
    uploadAvatar,
    deleteAvatar,
    validateFile,
    isUploading,
    isDeleting
  };
}
