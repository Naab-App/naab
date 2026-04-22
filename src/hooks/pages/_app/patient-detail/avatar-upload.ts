import { useCallback, useMemo } from 'react';
import { api } from '@/lib/app-data';
import type { PatientOptimisticContext } from '@/lib/app-data/patients/cache-utils';
import {
  onErrorPatient,
  onMutateUpdatePatient
} from '@/lib/app-data/patients/cache-utils';
import type { PatientListResponse } from '@/lib/domain-types/patients';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useMutation, useQueryClient } from '@/lib/react-query-compat';
import { useMutation as useConvexMutation } from 'convex/react';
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
  const generateUploadUrl = useConvexMutation(
    convexApi.uploads.generateUploadUrl
  );
  const savePatientPhoto = useConvexMutation(convexApi.uploads.savePatientPhoto);
  const removePatientPhoto = useConvexMutation(
    convexApi.uploads.removePatientPhoto
  );

  const uploadMutation = useMutation({
    mutationKey: ['patients', 'avatar', options.patientId],
    mutationFn: async ({ file }: UploadAvatarVariables) => {
      if (!convexClient) {
        throw new Error('Convex client is not configured');
      }

      const { uploadUrl } = await generateUploadUrl({
        category: 'patient-photo'
      });
      const storageId = await uploadFileToConvexStorage(
        uploadUrl,
        file,
        file.type || 'application/octet-stream'
      );
      const result = await savePatientPhoto({
        patientId: options.patientId,
        storageId
      });
      const photoUrl = result.photoUrl;
      if (!photoUrl) {
        throw new Error('No photo URL returned');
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
              p.id === options.patientId ? { ...p, photoUrl: data.photoUrl } : p
            )
          };
        }
      );
    }
  });

  const deleteMutation = useMutation({
    mutationKey: ['patients', 'avatar', 'delete', options.patientId],
    mutationFn: async (_variables: DeleteAvatarVariables) => {
      await removePatientPhoto({ patientId: options.patientId });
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

  const uploadConfigQuery = api.uploads.hooks.useUploadConfig();
  const allowedTypes =
    uploadConfigQuery.data?.allowedImageTypes ?? FALLBACK_ALLOWED_IMAGE_TYPES;
  const maxImageSize =
    uploadConfigQuery.data?.maxImageSize ?? FALLBACK_MAX_IMAGE_SIZE;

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
