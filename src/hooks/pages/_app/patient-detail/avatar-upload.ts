import { useCallback, useMemo } from 'react';
import { api } from '@/api';
import type { PatientOptimisticContext } from '@/api/patients/cache-utils';
import type { PatientListResponse } from '@/api/patients/types';
import {
  onErrorPatient,
  onMutateUpdatePatient
} from '@/api/patients/cache-utils';
import {
  deleteFileFn,
  getPresignedUploadUrlFn,
  getPublicUrlFromPresignedUrl,
  uploadToPresignedUrlFn
} from '@/api/uploads/requests';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

const FALLBACK_MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const FALLBACK_ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];

interface UsePatientAvatarUploadOptions {
  patientId: string;
  currentPhotoUrl?: string | null;
}

interface UploadAvatarVariables {
  file: File;
  previewUrl: string;
}

interface DeleteAvatarVariables {
  currentPhotoUrl: string | null;
}

export function usePatientAvatarUpload(options: UsePatientAvatarUploadOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationKey: ['patients', 'avatar', options.patientId],
    mutationFn: async ({ file }: UploadAvatarVariables) => {
      const extension = file.name.split('.').pop() || 'bin';
      const fileName = `patient-${options.patientId}-${Date.now()}.${extension}`;

      const presigned = await getPresignedUploadUrlFn({
        category: 'patient-photo',
        fileName,
        contentType: file.type,
        entityId: options.patientId
      });

      await uploadToPresignedUrlFn(presigned.uploadUrl, file);

      const photoUrl = getPublicUrlFromPresignedUrl(presigned.uploadUrl);

      try {
        await api.patients.functions.updatePatient(options.patientId, {
          photoUrl
        });
      } catch (error) {
        await deleteFileFn({ key: presigned.key }).catch(() => undefined);
        throw error;
      }

      if (options.currentPhotoUrl) {
        try {
          const oldUrl = new URL(options.currentPhotoUrl);
          const oldKey = oldUrl.pathname.startsWith('/')
            ? oldUrl.pathname.slice(1)
            : oldUrl.pathname;
          void deleteFileFn({ key: oldKey }).catch(() => undefined);
        } catch {
          void 0;
        }
      }

      return { photoUrl };
    },
    onMutate: async (variables) => {
      return onMutateUpdatePatient(queryClient, options.patientId, {
        photoUrl: variables.previewUrl
      });
    },
    onError: (_error, _variables, context) => {
      onErrorPatient(
        queryClient,
        options.patientId,
        context as PatientOptimisticContext
      );
    },
    onSuccess: (data) => {
      queryClient.setQueryData(
        api.patients.keys.detail(options.patientId),
        (old) => (old ? { ...old, photoUrl: data.photoUrl } : old)
      );
      queryClient.setQueriesData<PatientListResponse>(
        { queryKey: api.patients.keys.lists() },
        (old) => {
          if (!old) return old;

          return {
            ...old,
            data: old.data.map((p) =>
              p.id === options.patientId
                ? { ...p, photoUrl: data.photoUrl }
                : p
            )
          };
        }
      );
    }
  });

  const deleteMutation = useMutation({
    mutationKey: ['patients', 'avatar', 'delete', options.patientId],
    mutationFn: async ({ currentPhotoUrl }: DeleteAvatarVariables) => {
      await api.patients.functions.updatePatient(options.patientId, {
        photoUrl: null
      });
      if (currentPhotoUrl) {
        const url = new URL(currentPhotoUrl);
        const key = url.pathname.startsWith('/')
          ? url.pathname.slice(1)
          : url.pathname;
        await deleteFileFn({ key }).catch(() => undefined);
      }
    },
    onMutate: async () => {
      return onMutateUpdatePatient(queryClient, options.patientId, {
        photoUrl: null
      });
    },
    onError: (_error, _variables, context) => {
      onErrorPatient(
        queryClient,
        options.patientId,
        context as PatientOptimisticContext
      );
    },
    onSuccess: () => {
      queryClient.setQueryData(
        api.patients.keys.detail(options.patientId),
        (old) => (old ? { ...old, photoUrl: null } : old)
      );
      queryClient.setQueriesData<PatientListResponse>(
        { queryKey: api.patients.keys.lists() },
        (old) => {
          if (!old) return old;

          return {
            ...old,
            data: old.data.map((p) =>
              p.id === options.patientId ? { ...p, photoUrl: null } : p
            )
          };
        }
      );
    }
  });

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

  const { mutateAsync: uploadMutateAsync } = uploadMutation;
  const { mutateAsync: deleteMutateAsync } = deleteMutation;

  const uploadAvatar = useCallback(
    async (file: File, previewUrl: string) => {
      const validationMessage = validateFile(file);
      if (validationMessage) {
        throw new Error(validationMessage);
      }

      await uploadMutateAsync({ file, previewUrl });
    },
    [validateFile, uploadMutateAsync]
  );

  const deleteAvatar = useCallback(async () => {
    await deleteMutateAsync({
      currentPhotoUrl: options.currentPhotoUrl ?? null
    });
  }, [deleteMutateAsync, options.currentPhotoUrl]);

  const accept = useMemo(() => [...allowedTypes].join(','), [allowedTypes]);

  return {
    accept,
    uploadAvatar,
    deleteAvatar,
    validateFile,
    isUploading: uploadMutation.isPending,
    isDeleting: deleteMutation.isPending
  };
}
