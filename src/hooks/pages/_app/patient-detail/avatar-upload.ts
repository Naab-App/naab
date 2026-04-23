import { useCallback, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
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
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const uploadConfig = useQuery(
    convexApi.uploads.getConfig,
    authedQuerySkip ? 'skip' : {}
  );
  const generateUploadUrl = useMutation(
    convexApi.uploads.generateUploadUrl
  );
  const savePatientPhoto = useMutation(convexApi.uploads.savePatientPhoto);
  const removePatientPhoto = useMutation(
    convexApi.uploads.removePatientPhoto
  );

  const allowedTypes =
    uploadConfig?.allowedImageTypes ?? FALLBACK_ALLOWED_IMAGE_TYPES;
  const maxImageSize = uploadConfig?.maxImageSize ?? FALLBACK_MAX_IMAGE_SIZE;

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

      if (!convexClient) {
        throw new Error('Convex client is not configured');
      }

      setIsUploading(true);
      try {
        const { uploadUrl } = await generateUploadUrl({
          category: 'patient-photo'
        });
        const storageId = await uploadFileToConvexStorage(
          uploadUrl,
          file,
          file.type || 'application/octet-stream'
        );
        await savePatientPhoto({
          patientId: props.patientId,
          storageId
        });
      } finally {
        setIsUploading(false);
      }
    },
    [generateUploadUrl, props.patientId, savePatientPhoto, validateFile]
  );

  const deleteAvatar = useCallback(async () => {
    setIsDeleting(true);
    try {
      await removePatientPhoto({ patientId: props.patientId });
    } finally {
      setIsDeleting(false);
    }
  }, [props.patientId, removePatientPhoto]);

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
