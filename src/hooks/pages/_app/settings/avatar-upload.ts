import { useCallback, useMemo } from 'react';
import { api } from '@/api';
import {
  deleteFileFn,
  getPresignedUploadUrlFn,
  getPublicUrlFromPresignedUrl,
  uploadToPresignedUrlFn
} from '@/api/uploads/requests';
import { usersKeys } from '@/api/users/keys';
import { updateUserFn } from '@/api/users/requests';
import type { QueryKey } from '@tanstack/react-query';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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

interface UseUserAvatarUploadOptions {
  userId: string;
}

interface UploadAvatarVariables {
  file: File;
  previewUrl: string;
}

interface DeleteAvatarVariables {
  currentImageUrl: string | null;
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
  previousClinicStaffQueries: QueryDataSnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function updateItemUserImage(
  item: unknown,
  userId: string,
  nextImage: string | null
): unknown {
  if (!isRecord(item)) return item;

  const userRecord = isRecord(item.user) ? item.user : null;

  const matchesUserId =
    (typeof item.userId === 'string' && item.userId === userId) ||
    (typeof userRecord?.id === 'string' && userRecord.id === userId);

  if (!matchesUserId || !userRecord || userRecord.image === nextImage) {
    return item;
  }

  return {
    ...item,
    user: { ...userRecord, image: nextImage }
  };
}

function updateListUserImage(
  queryData: unknown,
  userId: string,
  nextImage: string | null,
  listKey: string
): unknown {
  if (queryData === undefined) return queryData;

  if (Array.isArray(queryData)) {
    return mapWithChangeDetection(queryData, userId, nextImage);
  }

  if (!isRecord(queryData)) return queryData;

  const items = queryData[listKey];
  if (!Array.isArray(items)) return queryData;

  const nextItems = mapWithChangeDetection(items, userId, nextImage);
  if (nextItems === items) return queryData;

  return { ...queryData, [listKey]: nextItems };
}

function mapWithChangeDetection(
  items: unknown[],
  userId: string,
  nextImage: string | null
): unknown[] {
  let didChange = false;
  const next = items.map((item) => {
    const updated = updateItemUserImage(item, userId, nextImage);
    if (updated !== item) didChange = true;

    return updated;
  });

  return didChange ? next : items;
}

function updateQueriesUserImage(
  queries: QueryDataSnapshot,
  userId: string,
  nextImage: string | null,
  listKey: string,
  setQueryData: (key: QueryKey, data: unknown) => void
) {
  for (const [queryKey, queryData] of queries) {
    const next = updateListUserImage(queryData, userId, nextImage, listKey);
    if (next !== queryData) {
      setQueryData(queryKey, next);
    }
  }
}

function restoreQueries(
  queries: QueryDataSnapshot,
  setQueryData: (key: QueryKey, data: unknown) => void
) {
  for (const [queryKey, queryData] of queries) {
    setQueryData(queryKey, queryData);
  }
}

const AFFECTED_QUERY_KEYS = {
  session: () => api.auth.keys.getSession,
  dentistLists: () => api.dentists.keys.lists(),
  clinicMembers: () => api.clinics.keys.membersList(),
  clinicStaff: () => api.clinics.keys.staff()
} as const;

export type UserAvatarUploadHook = ReturnType<typeof useUserAvatarUpload>;

export function useUserAvatarUpload(options: UseUserAvatarUploadOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation<
    { imageUrl: string },
    unknown,
    UploadAvatarVariables,
    AvatarUploadOptimisticContext
  >({
    mutationKey: ['users', 'avatar', options.userId],
    mutationFn: async (variables: UploadAvatarVariables) => {
      const extension = variables.file.name.split('.').pop() || 'bin';
      const fileName = `user-${options.userId}-${Date.now()}.${extension}`;

      const presigned = await getPresignedUploadUrlFn({
        category: 'patient-photo',
        fileName,
        contentType: variables.file.type
      });

      await uploadToPresignedUrlFn(presigned.uploadUrl, variables.file);

      const imageUrl = getPublicUrlFromPresignedUrl(presigned.uploadUrl);

      try {
        await updateUserFn({ image: imageUrl });
      } catch (error) {
        await deleteFileFn({ key: presigned.key }).catch(() => undefined);
        throw error;
      }

      await preloadImage(imageUrl);

      return { imageUrl };
    },
    onMutate: async (variables) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: AFFECTED_QUERY_KEYS.session() }),
        queryClient.cancelQueries({
          queryKey: AFFECTED_QUERY_KEYS.dentistLists()
        }),
        queryClient.cancelQueries({
          queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
        }),
        queryClient.cancelQueries({
          queryKey: AFFECTED_QUERY_KEYS.clinicStaff(),
          exact: false
        })
      ]);

      const previousSession = queryClient.getQueryData<SessionData>(
        AFFECTED_QUERY_KEYS.session()
      );
      const previousDentistsQueries = queryClient.getQueriesData({
        queryKey: AFFECTED_QUERY_KEYS.dentistLists()
      });
      const previousClinicMembersQueries = queryClient.getQueriesData({
        queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
      });
      const previousClinicStaffQueries = queryClient.getQueriesData({
        queryKey: AFFECTED_QUERY_KEYS.clinicStaff()
      });

      if (previousSession?.data?.user) {
        queryClient.setQueryData<SessionData>(AFFECTED_QUERY_KEYS.session(), {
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

      const setter = queryClient.setQueryData.bind(queryClient);

      updateQueriesUserImage(
        previousDentistsQueries,
        options.userId,
        variables.previewUrl,
        'data',
        setter
      );

      updateQueriesUserImage(
        previousClinicMembersQueries,
        options.userId,
        variables.previewUrl,
        'members',
        setter
      );

      updateQueriesUserImage(
        previousClinicStaffQueries,
        options.userId,
        variables.previewUrl,
        'members',
        setter
      );

      return {
        previousSession,
        previousDentistsQueries,
        previousClinicMembersQueries,
        previousClinicStaffQueries
      };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousSession) {
        queryClient.setQueryData(
          AFFECTED_QUERY_KEYS.session(),
          context.previousSession
        );
      }

      const setter = queryClient.setQueryData.bind(queryClient);
      restoreQueries(context?.previousDentistsQueries ?? [], setter);
      restoreQueries(context?.previousClinicMembersQueries ?? [], setter);
      restoreQueries(context?.previousClinicStaffQueries ?? [], setter);
    },
    onSuccess: (data) => {
      queryClient.setQueryData<SessionData>(
        AFFECTED_QUERY_KEYS.session(),
        (old) => {
          if (!old?.data?.user) return old;

          return {
            ...old,
            data: {
              ...old.data,
              user: { ...old.data.user, image: data.imageUrl }
            }
          };
        }
      );

      const setter = queryClient.setQueryData.bind(queryClient);

      updateQueriesUserImage(
        queryClient.getQueriesData({
          queryKey: AFFECTED_QUERY_KEYS.dentistLists()
        }),
        options.userId,
        data.imageUrl,
        'data',
        setter
      );

      updateQueriesUserImage(
        queryClient.getQueriesData({
          queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
        }),
        options.userId,
        data.imageUrl,
        'members',
        setter
      );

      updateQueriesUserImage(
        queryClient.getQueriesData({
          queryKey: AFFECTED_QUERY_KEYS.clinicStaff()
        }),
        options.userId,
        data.imageUrl,
        'members',
        setter
      );

      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.session(),
        refetchType: 'none'
      });
      queryClient.invalidateQueries({ queryKey: usersKeys.all });
      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.dentistLists(),
        refetchType: 'none'
      });
      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.clinicMembers(),
        refetchType: 'none'
      });
      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.clinicStaff(),
        exact: false,
        refetchType: 'none'
      });
    }
  });

  const deleteMutation = useMutation<
    void,
    unknown,
    DeleteAvatarVariables,
    AvatarUploadOptimisticContext
  >({
    mutationKey: ['users', 'avatar', 'delete', options.userId],
    mutationFn: async (variables: DeleteAvatarVariables) => {
      await updateUserFn({ image: null });

      if (variables.currentImageUrl) {
        let key: string | null = null;
        try {
          const url = new URL(variables.currentImageUrl);
          key = url.pathname.startsWith('/')
            ? url.pathname.slice(1)
            : url.pathname;
        } catch {
          key = null;
        }

        if (key) {
          await deleteFileFn({ key }).catch(() => undefined);
        }
      }
    },
    onMutate: async () => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: AFFECTED_QUERY_KEYS.session() }),
        queryClient.cancelQueries({
          queryKey: AFFECTED_QUERY_KEYS.dentistLists()
        }),
        queryClient.cancelQueries({
          queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
        }),
        queryClient.cancelQueries({
          queryKey: AFFECTED_QUERY_KEYS.clinicStaff(),
          exact: false
        })
      ]);

      const previousSession = queryClient.getQueryData<SessionData>(
        AFFECTED_QUERY_KEYS.session()
      );
      const previousDentistsQueries = queryClient.getQueriesData({
        queryKey: AFFECTED_QUERY_KEYS.dentistLists()
      });
      const previousClinicMembersQueries = queryClient.getQueriesData({
        queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
      });
      const previousClinicStaffQueries = queryClient.getQueriesData({
        queryKey: AFFECTED_QUERY_KEYS.clinicStaff()
      });

      if (previousSession?.data?.user) {
        queryClient.setQueryData<SessionData>(AFFECTED_QUERY_KEYS.session(), {
          ...previousSession,
          data: {
            ...previousSession.data,
            user: {
              ...previousSession.data.user,
              image: null
            }
          }
        });
      }

      const setter = queryClient.setQueryData.bind(queryClient);

      updateQueriesUserImage(
        previousDentistsQueries,
        options.userId,
        null,
        'data',
        setter
      );

      updateQueriesUserImage(
        previousClinicMembersQueries,
        options.userId,
        null,
        'members',
        setter
      );

      updateQueriesUserImage(
        previousClinicStaffQueries,
        options.userId,
        null,
        'members',
        setter
      );

      return {
        previousSession,
        previousDentistsQueries,
        previousClinicMembersQueries,
        previousClinicStaffQueries
      };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousSession) {
        queryClient.setQueryData(
          AFFECTED_QUERY_KEYS.session(),
          context.previousSession
        );
      }

      const setter = queryClient.setQueryData.bind(queryClient);
      restoreQueries(context?.previousDentistsQueries ?? [], setter);
      restoreQueries(context?.previousClinicMembersQueries ?? [], setter);
      restoreQueries(context?.previousClinicStaffQueries ?? [], setter);
    },
    onSuccess: () => {
      queryClient.setQueryData<SessionData>(
        AFFECTED_QUERY_KEYS.session(),
        (old) => {
          if (!old?.data?.user) return old;

          return {
            ...old,
            data: {
              ...old.data,
              user: { ...old.data.user, image: null }
            }
          };
        }
      );

      const setter = queryClient.setQueryData.bind(queryClient);

      updateQueriesUserImage(
        queryClient.getQueriesData({
          queryKey: AFFECTED_QUERY_KEYS.dentistLists()
        }),
        options.userId,
        null,
        'data',
        setter
      );

      updateQueriesUserImage(
        queryClient.getQueriesData({
          queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
        }),
        options.userId,
        null,
        'members',
        setter
      );

      updateQueriesUserImage(
        queryClient.getQueriesData({
          queryKey: AFFECTED_QUERY_KEYS.clinicStaff()
        }),
        options.userId,
        null,
        'members',
        setter
      );

      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.session(),
        refetchType: 'none'
      });
      queryClient.invalidateQueries({ queryKey: usersKeys.all });
      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.dentistLists()
      });
      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.clinicMembers()
      });
      queryClient.invalidateQueries({
        queryKey: AFFECTED_QUERY_KEYS.clinicStaff(),
        exact: false
      });
    }
  });
  const { mutateAsync: uploadAvatarAsync, isPending: isUploading } =
    uploadMutation;
  const { mutateAsync: deleteAvatarAsync, isPending: isDeleting } =
    deleteMutation;

  const { data: uploadConfig } = api.uploads.hooks.useUploadConfig();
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

  const canUpload = Boolean(options.userId);

  const accept = useMemo(() => [...allowedTypes].join(','), [allowedTypes]);

  const deleteAvatar = useCallback(async () => {
    const currentImageUrl =
      queryClient.getQueryData<SessionData>(AFFECTED_QUERY_KEYS.session())?.data
        ?.user?.image ?? null;
    await deleteAvatarAsync({ currentImageUrl });
  }, [deleteAvatarAsync, queryClient]);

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
