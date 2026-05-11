import { useCallback, useState } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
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
  const generateUploadUrl = uploadsHooks.useGenerateUploadUrl();
  const saveCurrentUserAvatar = uploadsHooks.useSaveCurrentUserAvatar();
  const removeCurrentUserAvatar = uploadsHooks.useRemoveCurrentUserAvatar();

  const uploadAvatar = useCallback(
    async (file: File, _previewUrl: string) => {
      if (!props.userId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      try {
        return await uploadImageAsset({
          file,
          category: 'user-avatar',
          validateFile,
          generateUploadUrl: generateUploadUrl.mutateAsync,
          saveImage: saveCurrentUserAvatar.mutateAsync,
          getImageUrl: (result) => result.imageUrl
        });
      } finally {
        setIsUploading(false);
      }
    },
    [
      generateUploadUrl.mutateAsync,
      props.userId,
      saveCurrentUserAvatar.mutateAsync,
      t,
      validateFile
    ]
  );

  const canUpload = !!props.userId;

  const deleteAvatar = useCallback(async () => {
    setIsDeleting(true);
    try {
      await removeCurrentUserAvatar.mutateAsync({});
    } finally {
      setIsDeleting(false);
    }
  }, [removeCurrentUserAvatar.mutateAsync]);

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
