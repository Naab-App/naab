import { useCallback, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  deleteFileFn,
  getPresignedUploadUrlFn,
  getPublicUrlFromPresignedUrl,
  uploadToPresignedUrlFn,
  uploads
} from '@/api/uploads';
import { authKeys } from '@/api/auth';
import { updateUserFn, usersKeys } from '@/api/users';

const FALLBACK_ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];
const FALLBACK_MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface UseUserAvatarUploadOptions {
  userId: string;
}

interface UploadAvatarVariables {
  file: File;
  previewUrl: string;
}

interface SessionData {
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      image: string | null;
      emailVerified: boolean;
      createdAt: string;
      updatedAt: string;
    };
    session: unknown;
  } | null;
  error: unknown;
}

export type UserAvatarUploadHook = ReturnType<typeof useUserAvatarUpload>;

export function useUserAvatarUpload(options: UseUserAvatarUploadOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const uploadConfigQuery = uploads.useUploadConfig();

  const uploadMutation = useMutation({
    mutationKey: ['users', 'avatar', options.userId],
    mutationFn: async ({ file }: UploadAvatarVariables) => {
      const extension = file.name.split('.').pop() || 'bin';
      const fileName = `user-${options.userId}.${extension}`;

      const presigned = await getPresignedUploadUrlFn({
        category: 'patient-photo',
        fileName,
        contentType: file.type,
        entityId: options.userId
      });

      await uploadToPresignedUrlFn(presigned.uploadUrl, file);

      const imageUrl = getPublicUrlFromPresignedUrl(presigned.uploadUrl);

      try {
        await updateUserFn({ image: imageUrl });
      } catch (error) {
        await deleteFileFn({ key: presigned.key }).catch(() => undefined);
        throw error;
      }

      return { imageUrl };
    },
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: authKeys.getSession });
      const previousSession = queryClient.getQueryData<SessionData>(authKeys.getSession);

      if (previousSession?.data?.user) {
        queryClient.setQueryData<SessionData>(authKeys.getSession, {
          ...previousSession,
          data: {
            ...previousSession.data,
            user: {
              ...previousSession.data.user,
              image: variables.previewUrl
            }
          }
        });
      }

      return { previousSession };
    },
    onError: (_error, _variables, context) => {
      const ctx = context as { previousSession: SessionData | undefined } | undefined;
      if (ctx?.previousSession) {
        queryClient.setQueryData(authKeys.getSession, ctx.previousSession);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData<SessionData>(authKeys.getSession, (old) => {
        if (!old?.data?.user) return old;

        return {
          ...old,
          data: {
            ...old.data,
            user: {
              ...old.data.user,
              image: data.imageUrl
            }
          }
        };
      });

      queryClient.invalidateQueries({ queryKey: authKeys.getSession });
      queryClient.invalidateQueries({ queryKey: usersKeys.all });
    }
  });
  const { mutateAsync: uploadAvatarAsync, isPending: isUploading } = uploadMutation;

  const allowedTypes = useMemo(
    () => uploadConfigQuery.data?.allowedImageTypes ?? FALLBACK_ALLOWED_TYPES,
    [uploadConfigQuery.data?.allowedImageTypes]
  );
  const maxImageSize = useMemo(
    () => uploadConfigQuery.data?.maxImageSize ?? FALLBACK_MAX_IMAGE_SIZE,
    [uploadConfigQuery.data?.maxImageSize]
  );

  const formatMaxSize = useCallback((bytes: number) => {
    const sizeMb = bytes / 1024 / 1024;
    return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
  }, []);

  const validateFile = useCallback(
    (file: File) => {
      if (uploadConfigQuery.data && !uploadConfigQuery.data.enabled) {
        return t('settings.profile.avatar.uploadDisabled');
      }

      if (!file.type || !allowedTypes.includes(file.type)) {
        return t('settings.profile.avatar.invalidType', {
          types: allowedTypes.join(', ')
        });
      }

      if (file.size > maxImageSize) {
        return t('settings.profile.avatar.fileTooLarge', {
          size: formatMaxSize(maxImageSize)
        });
      }

      return null;
    },
    [uploadConfigQuery.data, allowedTypes, maxImageSize, formatMaxSize, t]
  );

  const uploadAvatar = useCallback(
    async (file: File, previewUrl: string) => {
      const validationMessage = validateFile(file);
      if (validationMessage) {
        throw new Error(validationMessage);
      }

      if (!options.userId) {
        throw new Error(t('errors.default'));
      }

      await uploadAvatarAsync({ file, previewUrl });
    },
    [validateFile, uploadAvatarAsync, options.userId, t]
  );

  const isStorageEnabled = uploadConfigQuery.data?.enabled ?? true;
  const canUpload = Boolean(options.userId) && isStorageEnabled;
  const disabledReason = useMemo(
    () =>
      uploadConfigQuery.data && !uploadConfigQuery.data.enabled
        ? t('settings.profile.avatar.uploadDisabled')
        : undefined,
    [uploadConfigQuery.data, t]
  );

  const accept = useMemo(() => allowedTypes.join(','), [allowedTypes]);

  return {
    accept,
    uploadAvatar,
    validateFile,
    isUploading,
    canUpload,
    disabledReason
  };
}

