import { useCallback, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import { useTranslation } from 'react-i18next';
import {
  uploadImageAsset,
  useImageUploadValidation
} from './shared-image-upload';

interface UserAvatarUploadPropsHook {
  userId: string;
}

export function useUserAvatarUpload(props: UserAvatarUploadPropsHook) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { accept, validateFile } = useImageUploadValidation({
    invalidTypeKey: 'settings.profile.avatar.invalidType',
    fileTooLargeKey: 'settings.profile.avatar.fileTooLarge'
  });
  const generateUploadUrl = useMutation(convexApi.uploads.generateUploadUrl);
  const saveCurrentUserAvatar = useMutation(
    convexApi.uploads.saveCurrentUserAvatar
  );
  const removeCurrentUserAvatar = useMutation(
    convexApi.uploads.removeCurrentUserAvatar
  );

  const uploadAvatar = useCallback(
    async (file: File, _previewUrl: string) => {
      if (!props.userId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      try {
        await uploadImageAsset({
          file,
          category: 'user-avatar',
          validateFile,
          generateUploadUrl,
          saveImage: saveCurrentUserAvatar,
          getImageUrl: (result) => result.imageUrl
        });
      } finally {
        setIsUploading(false);
      }
    },
    [generateUploadUrl, props.userId, saveCurrentUserAvatar, t, validateFile]
  );

  const canUpload = Boolean(props.userId);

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
