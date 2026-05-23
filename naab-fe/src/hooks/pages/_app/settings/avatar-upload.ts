import { useCallback } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import { applyOptimisticCurrentUserImageToCache } from '@/lib/convex/optimistics';
import { useQueryClient } from '@tanstack/react-query';
import { useManagedImageUpload } from './shared-image-upload';

interface UserAvatarUploadPropsHook {
  userId: string;
}

export function useUserAvatarUpload(props: UserAvatarUploadPropsHook) {
  const queryClient = useQueryClient();
  const saveCurrentUserAvatar = uploadsHooks.useSaveCurrentUserAvatar();
  const removeCurrentUserAvatar = uploadsHooks.useRemoveCurrentUserAvatar();

  const getUploadOptimistic = useCallback(
    (previewUrl: string) =>
      applyOptimisticCurrentUserImageToCache(queryClient, previewUrl),
    [queryClient]
  );

  const getDeleteOptimistic = useCallback(
    () => applyOptimisticCurrentUserImageToCache(queryClient, undefined),
    [queryClient]
  );

  const imageUpload = useManagedImageUpload({
    entityId: props.userId,
    category: 'user-avatar',
    validationKeys: {
      invalidTypeKey: 'settings.profile.avatar.invalidType',
      fileTooLargeKey: 'settings.profile.avatar.fileTooLarge'
    },
    getUploadOptimistic,
    getDeleteOptimistic,
    saveImage: saveCurrentUserAvatar.mutateAsync,
    removeImage: () => removeCurrentUserAvatar.mutateAsync({}),
    getImageUrl: (result) => result.imageUrl
  });

  return {
    accept: imageUpload.accept,
    uploadAvatar: imageUpload.upload,
    deleteAvatar: imageUpload.deleteImage,
    validateFile: imageUpload.validateFile,
    isUploading: imageUpload.isUploading,
    isDeleting: imageUpload.isDeleting,
    canUpload: imageUpload.canUpload
  };
}
