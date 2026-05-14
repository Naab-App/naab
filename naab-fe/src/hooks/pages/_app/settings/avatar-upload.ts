import { useCallback, useState } from 'react';
import { applyOptimisticCurrentUserImageToCache } from '@/lib/convex/cache-updates';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { useQueryClient } from '@tanstack/react-query';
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
  const queryClient = useQueryClient();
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
    async (file: File, previewUrl: string) => {
      if (!props.userId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      const optimisticUpdate = applyOptimisticCurrentUserImageToCache(
        queryClient,
        previewUrl
      );

      try {
        return await uploadImageAsset({
          file,
          category: 'user-avatar',
          validateFile,
          generateUploadUrl: generateUploadUrl.mutateAsync,
          saveImage: saveCurrentUserAvatar.mutateAsync,
          getImageUrl: (result) => result.imageUrl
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
      props.userId,
      queryClient,
      saveCurrentUserAvatar.mutateAsync,
      t,
      validateFile
    ]
  );

  const canUpload = !!props.userId;

  const deleteAvatar = useCallback(async () => {
    setIsDeleting(true);
    const optimisticUpdate = applyOptimisticCurrentUserImageToCache(
      queryClient,
      undefined
    );

    try {
      await removeCurrentUserAvatar.mutateAsync({});
    } catch (error) {
      optimisticUpdate.rollback();
      throw error;
    } finally {
      setIsDeleting(false);
    }
  }, [queryClient, removeCurrentUserAvatar.mutateAsync]);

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
