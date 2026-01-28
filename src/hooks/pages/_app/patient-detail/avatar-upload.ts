import { useCallback, useMemo } from 'react';

import { patientsKeys, updatePatientFn } from '@/api/patients';
import {
  type PatientOptimisticContext,
  optimisticUpdatePatient,
  rollbackPatient
} from '@/api/patients/cache-utils';
import {
  deleteFileFn,
  getPresignedUploadUrlFn,
  getPublicUrlFromPresignedUrl,
  uploadToPresignedUrlFn,
  uploads
} from '@/api/uploads';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

const FALLBACK_ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];
const FALLBACK_MAX_IMAGE_SIZE = 5 * 1024 * 1024;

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
  const uploadConfigQuery = uploads.useUploadConfig();

  const uploadMutation = useMutation({
    mutationKey: ['patients', 'avatar', options.patientId],
    mutationFn: async ({ file }: UploadAvatarVariables) => {
      const extension = file.name.split('.').pop() || 'bin';
      const fileName = `patient-${options.patientId}.${extension}`;

      const presigned = await getPresignedUploadUrlFn({
        category: 'patient-photo',
        fileName,
        contentType: file.type,
        entityId: options.patientId
      });

      await uploadToPresignedUrlFn(presigned.uploadUrl, file);

      const photoUrl = getPublicUrlFromPresignedUrl(presigned.uploadUrl);

      try {
        await updatePatientFn(options.patientId, { photoUrl });
      } catch (error) {
        await deleteFileFn({ key: presigned.key }).catch(() => undefined);
        throw error;
      }

      return { photoUrl };
    },
    onMutate: async (variables) => {
      return optimisticUpdatePatient(queryClient, options.patientId, {
        photoUrl: variables.previewUrl
      });
    },
    onError: (_error, _variables, context) => {
      rollbackPatient(
        queryClient,
        options.patientId,
        context as PatientOptimisticContext
      );
    },
    onSuccess: (data) => {
      queryClient.setQueryData(patientsKeys.detail(options.patientId), (old) =>
        old ? { ...old, photoUrl: data.photoUrl } : old
      );
      queryClient.invalidateQueries({ queryKey: patientsKeys.all });
      queryClient.invalidateQueries({
        queryKey: patientsKeys.detail(options.patientId)
      });
      queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
    }
  });

  const deleteMutation = useMutation({
    mutationKey: ['patients', 'avatar', 'delete', options.patientId],
    mutationFn: async ({ currentPhotoUrl }: DeleteAvatarVariables) => {
      await updatePatientFn(options.patientId, { photoUrl: null });
      if (currentPhotoUrl) {
        const url = new URL(currentPhotoUrl);
        const key = url.pathname.startsWith('/')
          ? url.pathname.slice(1)
          : url.pathname;
        await deleteFileFn({ key }).catch(() => undefined);
      }
    },
    onMutate: async () => {
      return optimisticUpdatePatient(queryClient, options.patientId, {
        photoUrl: null
      });
    },
    onError: (_error, _variables, context) => {
      rollbackPatient(
        queryClient,
        options.patientId,
        context as PatientOptimisticContext
      );
    },
    onSuccess: () => {
      queryClient.setQueryData(patientsKeys.detail(options.patientId), (old) =>
        old ? { ...old, photoUrl: null } : old
      );
      queryClient.invalidateQueries({ queryKey: patientsKeys.all });
      queryClient.invalidateQueries({
        queryKey: patientsKeys.detail(options.patientId)
      });
      queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
    }
  });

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
        return t('patientDetail.avatar.uploadDisabled');
      }

      if (!file.type || !allowedTypes.includes(file.type)) {
        return t('patientDetail.avatar.invalidType', {
          types: allowedTypes.join(', ')
        });
      }

      if (file.size > maxImageSize) {
        return t('patientDetail.avatar.fileTooLarge', {
          size: formatMaxSize(maxImageSize)
        });
      }

      return null;
    },
    [uploadConfigQuery.data, allowedTypes, maxImageSize, formatMaxSize, t]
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

  const isStorageEnabled = uploadConfigQuery.data?.enabled ?? true;
  const disabledReason = useMemo(
    () =>
      uploadConfigQuery.data && !uploadConfigQuery.data.enabled
        ? t('patientDetail.avatar.uploadDisabled')
        : undefined,
    [uploadConfigQuery.data, t]
  );

  const accept = useMemo(() => allowedTypes.join(','), [allowedTypes]);

  return {
    accept,
    uploadAvatar,
    deleteAvatar,
    validateFile,
    isUploading: uploadMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isStorageEnabled,
    disabledReason
  };
}
