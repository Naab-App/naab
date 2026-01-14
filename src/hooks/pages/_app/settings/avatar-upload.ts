import { useCallback, useMemo } from 'react';

import { authKeys } from '@/api/auth';
import { clinicsKeys } from '@/api/clinics';
import { dentistsKeys } from '@/api/dentists';
import {
  deleteFileFn,
  getPresignedUploadUrlFn,
  getPublicUrlFromPresignedUrl,
  uploadToPresignedUrlFn,
  uploads
} from '@/api/uploads';
import { updateUserFn, usersKeys } from '@/api/users';
import {
  type QueryKey,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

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

type QueryDataSnapshot = Array<[QueryKey, unknown]>;

interface AvatarUploadOptimisticContext {
  previousSession: SessionData | undefined;
  previousDentistsQueries: QueryDataSnapshot;
  previousClinicMembersQueries: QueryDataSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function updateDentistItemUserImage(
  item: unknown,
  userId: string,
  nextImage: string | null
): unknown {
  if (!isRecord(item)) return item;

  const itemUserId = item.userId;
  const user = item.user;

  const userRecord = isRecord(user) ? user : null;
  const userRecordId = userRecord?.id;

  const matchesUserId =
    (typeof itemUserId === 'string' && itemUserId === userId) ||
    (typeof userRecordId === 'string' && userRecordId === userId);

  if (!matchesUserId || !userRecord) {
    return item;
  }

  if (userRecord.image === nextImage) {
    return item;
  }

  return {
    ...item,
    user: {
      ...userRecord,
      image: nextImage
    }
  };
}

function updateDentistsListUserImage(
  queryData: unknown,
  userId: string,
  nextImage: string | null
): unknown {
  if (queryData === undefined) return queryData;

  if (Array.isArray(queryData)) {
    let didChange = false;
    const next = queryData.map((item) => {
      const updated = updateDentistItemUserImage(item, userId, nextImage);
      if (updated !== item) {
        didChange = true;
      }
      return updated;
    });
    return didChange ? next : queryData;
  }

  if (isRecord(queryData) && Array.isArray(queryData.data)) {
    let didChange = false;
    const nextData = (queryData.data as unknown[]).map((item) => {
      const updated = updateDentistItemUserImage(item, userId, nextImage);
      if (updated !== item) {
        didChange = true;
      }
      return updated;
    });

    if (!didChange) return queryData;

    return {
      ...queryData,
      data: nextData
    };
  }

  return queryData;
}

function updateClinicMemberItemUserImage(
  item: unknown,
  userId: string,
  nextImage: string | null
): unknown {
  if (!isRecord(item)) return item;

  const itemUserId = item.userId;
  const user = item.user;

  const userRecord = isRecord(user) ? user : null;
  const userRecordId = userRecord?.id;

  const matchesUserId =
    (typeof itemUserId === 'string' && itemUserId === userId) ||
    (typeof userRecordId === 'string' && userRecordId === userId);

  if (!matchesUserId || !userRecord) {
    return item;
  }

  if (userRecord.image === nextImage) {
    return item;
  }

  return {
    ...item,
    user: {
      ...userRecord,
      image: nextImage
    }
  };
}

function updateClinicMembersListUserImage(
  queryData: unknown,
  userId: string,
  nextImage: string | null
): unknown {
  if (queryData === undefined) return queryData;

  if (Array.isArray(queryData)) {
    let didChange = false;
    const next = queryData.map((item) => {
      const updated = updateClinicMemberItemUserImage(item, userId, nextImage);
      if (updated !== item) {
        didChange = true;
      }
      return updated;
    });
    return didChange ? next : queryData;
  }

  if (isRecord(queryData) && Array.isArray(queryData.members)) {
    let didChange = false;
    const nextMembers = (queryData.members as unknown[]).map((item) => {
      const updated = updateClinicMemberItemUserImage(item, userId, nextImage);
      if (updated !== item) {
        didChange = true;
      }
      return updated;
    });

    if (!didChange) return queryData;

    return {
      ...queryData,
      members: nextMembers
    };
  }

  return queryData;
}

export type UserAvatarUploadHook = ReturnType<typeof useUserAvatarUpload>;

export function useUserAvatarUpload(options: UseUserAvatarUploadOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const uploadConfigQuery = uploads.useUploadConfig();

  const uploadMutation = useMutation<
    { imageUrl: string },
    unknown,
    UploadAvatarVariables,
    AvatarUploadOptimisticContext
  >({
    mutationKey: ['users', 'avatar', options.userId],
    mutationFn: async ({ file }: UploadAvatarVariables) => {
      const extension = file.name.split('.').pop() || 'bin';
      const fileName = `user-${options.userId}.${extension}`;

      const presigned = await getPresignedUploadUrlFn({
        category: 'patient-photo',
        fileName,
        contentType: file.type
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
      await Promise.all([
        queryClient.cancelQueries({ queryKey: authKeys.getSession }),
        queryClient.cancelQueries({ queryKey: dentistsKeys.lists() }),
        queryClient.cancelQueries({ queryKey: clinicsKeys.membersList() })
      ]);

      const previousSession = queryClient.getQueryData<SessionData>(
        authKeys.getSession
      );
      const previousDentistsQueries = queryClient.getQueriesData({
        queryKey: dentistsKeys.lists()
      });
      const previousClinicMembersQueries = queryClient.getQueriesData({
        queryKey: clinicsKeys.membersList()
      });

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

      for (const [queryKey, queryData] of previousDentistsQueries) {
        const next = updateDentistsListUserImage(
          queryData,
          options.userId,
          variables.previewUrl
        );
        if (next !== queryData) {
          queryClient.setQueryData(queryKey, next);
        }
      }

      for (const [queryKey, queryData] of previousClinicMembersQueries) {
        const next = updateClinicMembersListUserImage(
          queryData,
          options.userId,
          variables.previewUrl
        );
        if (next !== queryData) {
          queryClient.setQueryData(queryKey, next);
        }
      }

      return {
        previousSession,
        previousDentistsQueries,
        previousClinicMembersQueries
      };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousSession) {
        queryClient.setQueryData(authKeys.getSession, context.previousSession);
      }

      for (const [queryKey, queryData] of context?.previousDentistsQueries ??
        []) {
        queryClient.setQueryData(queryKey, queryData);
      }

      for (const [
        queryKey,
        queryData
      ] of context?.previousClinicMembersQueries ?? []) {
        queryClient.setQueryData(queryKey, queryData);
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

      const dentistsQueries = queryClient.getQueriesData({
        queryKey: dentistsKeys.lists()
      });
      for (const [queryKey, queryData] of dentistsQueries) {
        const next = updateDentistsListUserImage(
          queryData,
          options.userId,
          data.imageUrl
        );
        if (next !== queryData) {
          queryClient.setQueryData(queryKey, next);
        }
      }

      const clinicMembersQueries = queryClient.getQueriesData({
        queryKey: clinicsKeys.membersList()
      });
      for (const [queryKey, queryData] of clinicMembersQueries) {
        const next = updateClinicMembersListUserImage(
          queryData,
          options.userId,
          data.imageUrl
        );
        if (next !== queryData) {
          queryClient.setQueryData(queryKey, next);
        }
      }

      queryClient.invalidateQueries({ queryKey: authKeys.getSession });
      queryClient.invalidateQueries({ queryKey: usersKeys.all });
      queryClient.invalidateQueries({ queryKey: dentistsKeys.lists() });
      queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
    }
  });
  const { mutateAsync: uploadAvatarAsync, isPending: isUploading } =
    uploadMutation;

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
