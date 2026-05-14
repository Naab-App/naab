import { useCallback, useMemo, useState } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { useTranslation } from 'react-i18next';
import { formatBytesAsMbLabel } from '@/utils/common/format-file-size';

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
          size: formatBytesAsMbLabel(maxImageSize)
        });
      }

      return null;
    },
    [allowedTypes, maxImageSize, t]
  );

  const uploadAvatar = useCallback(
    async (file: File, _previewUrl: string) => {
      const validationMessage = validateFile(file);
      if (validationMessage) {
        throw new Error(validationMessage);
      }

      setIsUploading(true);
      try {
        const { uploadUrl, storageId, uploadHeaders } =
          await generateUploadUrl.mutateAsync({
            category: 'patient-photo',
            contentType: file.type || 'application/octet-stream',
            patientId: props.patientId
          });
        await uploadFileToS3PresignedUrl(
          uploadUrl,
          file,
          file.type || 'application/octet-stream',
          uploadHeaders
        );
        const result = await savePatientPhoto.mutateAsync({
          patientId: props.patientId,
          storageId
        });

        if (!result.photoUrl) {
          throw new Error('No photo URL returned');
        }

        return result.photoUrl;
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
