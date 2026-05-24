import { useCallback, useState } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import {
  applyOptimisticCurrentUserImageToCache,
  runWithOptimisticSnapshot
} from '@/lib/convex/optimistics';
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

  const assertUserReady = useCallback(() => {
    if (!props.userId) {
      throw new Error(t('errors.default'));
    }
  }, [props.userId, t]);

  const uploadAvatar = useCallback(
    async (file: File, previewUrl: string) => {
      assertUserReady();
      setIsUploading(true);
      const snapshot = applyOptimisticCurrentUserImageToCache(
        queryClient,
        previewUrl
      );

      try {
        return await runWithOptimisticSnapshot(snapshot, () =>
          uploadImageAsset({
            file,
            category: 'user-avatar',
            validateFile,
            generateUploadUrl: generateUploadUrl.mutateAsync,
            saveImage: saveCurrentUserAvatar.mutateAsync,
            getImageUrl: (result) => result.imageUrl
          })
        );
      } finally {
        setIsUploading(false);
      }
    },
    [
      assertUserReady,
      generateUploadUrl.mutateAsync,
      queryClient,
      saveCurrentUserAvatar.mutateAsync,
      validateFile
    ]
  );

  const deleteAvatar = useCallback(async () => {
    assertUserReady();
    setIsDeleting(true);
    const snapshot = applyOptimisticCurrentUserImageToCache(
      queryClient,
      undefined
    );

    try {
      await runWithOptimisticSnapshot(snapshot, () =>
        removeCurrentUserAvatar.mutateAsync({})
      );
    } finally {
      setIsDeleting(false);
    }
  }, [assertUserReady, queryClient, removeCurrentUserAvatar.mutateAsync]);

  return {
    accept,
    uploadAvatar,
    deleteAvatar,
    validateFile,
    isUploading,
    isDeleting,
    canUpload: !!props.userId
  };
}
