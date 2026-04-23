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

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

interface UserAvatarUploadPropsHook {
  userId: string;
}

export function useUserAvatarUpload(props: UserAvatarUploadPropsHook) {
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
  const saveCurrentUserAvatar = useMutation(
    convexApi.uploads.saveCurrentUserAvatar
  );
  const removeCurrentUserAvatar = useMutation(
    convexApi.uploads.removeCurrentUserAvatar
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
        return t('settings.profile.avatar.invalidType', {
          types: [...allowedTypes].join(', ')
        });
      }

      if (file.size > maxImageSize) {
        return t('settings.profile.avatar.fileTooLarge', {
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

      if (!props.userId) {
        throw new Error(t('errors.default'));
      }

      if (!convexClient) {
        throw new Error('Convex client is not configured');
      }

      setIsUploading(true);
      try {
        const { uploadUrl } = await generateUploadUrl({
          category: 'user-avatar'
        });
        const storageId = await uploadFileToConvexStorage(
          uploadUrl,
          file,
          file.type || 'application/octet-stream'
        );
        const result = await saveCurrentUserAvatar({ storageId });
        const imageUrl = result.imageUrl;
        if (!imageUrl) {
          throw new Error('No image URL returned');
        }
        await preloadImage(imageUrl);
      } finally {
        setIsUploading(false);
      }
    },
    [generateUploadUrl, props.userId, saveCurrentUserAvatar, t, validateFile]
  );

  const canUpload = Boolean(props.userId);

  const accept = useMemo(() => [...allowedTypes].join(','), [allowedTypes]);

  const deleteAvatar = useCallback(async () => {
    setIsDeleting(true);
    try {
      await removeCurrentUserAvatar({});
    } finally {
      setIsDeleting(false);
    }
  }, [removeCurrentUserAvatar]);

  return {
    accept,
    uploadAvatar,
    deleteAvatar,
    validateFile,
    isUploading,
    isDeleting,
    canUpload
  };
}
