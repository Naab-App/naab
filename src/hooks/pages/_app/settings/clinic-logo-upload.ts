import { useCallback, useMemo } from 'react';
import { api } from '@/api';
import { clinicsKeys } from '@/api/clinics/keys';
import { functions as clinicFunctions } from '@/api/clinics/requests';
import type { GetActiveClinicResponse } from '@/api/clinics/types';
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

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

interface UseClinicLogoUploadOptions {
  clinicId: string;
}

interface UploadLogoVariables {
  file: File;
  previewUrl: string;
}

export type ClinicLogoUploadHook = ReturnType<typeof useClinicLogoUpload>;

export function useClinicLogoUpload(options: UseClinicLogoUploadOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation<
    { logoUrl: string },
    unknown,
    UploadLogoVariables
  >({
    mutationKey: ['clinics', 'logo', options.clinicId],
    mutationFn: async ({ file }: UploadLogoVariables) => {
      const extension = file.name.split('.').pop() || 'bin';
      const fileName = `clinic-${options.clinicId}-${Date.now()}.${extension}`;

      const presigned = await getPresignedUploadUrlFn({
        category: 'organization-logo',
        fileName,
        contentType: file.type
      });

      await uploadToPresignedUrlFn(presigned.uploadUrl, file);

      const logoUrl = getPublicUrlFromPresignedUrl(presigned.uploadUrl);

      try {
        await clinicFunctions.updateClinic({ data: { logo: logoUrl } });
      } catch (error) {
        await deleteFileFn({ key: presigned.key }).catch(() => undefined);
        throw error;
      }

      await preloadImage(logoUrl);

      return { logoUrl };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<GetActiveClinicResponse>(
        clinicsKeys.active,
        (old) => {
          if (!old) return old;

          return { ...old, logo: data.logoUrl };
        }
      );

      queryClient.invalidateQueries({
        queryKey: clinicsKeys.active,
        refetchType: 'none'
      });
      queryClient.invalidateQueries({
        queryKey: clinicsKeys.lists(),
        refetchType: 'none'
      });
      queryClient.invalidateQueries({
        queryKey: clinicsKeys.listWithOwner()
      });
    }
  });

  const { mutateAsync: uploadLogoAsync, isPending: isUploading } =
    uploadMutation;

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
        return t('settings.clinic.logo.invalidType', {
          types: [...allowedTypes].join(', ')
        });
      }

      if (file.size > maxImageSize) {
        return t('settings.clinic.logo.fileTooLarge', {
          size: formatMaxSize(maxImageSize)
        });
      }

      return null;
    },
    [allowedTypes, formatMaxSize, maxImageSize, t]
  );

  const uploadLogo = useCallback(
    async (file: File, previewUrl: string) => {
      const validationMessage = validateFile(file);
      if (validationMessage) {
        throw new Error(validationMessage);
      }

      if (!options.clinicId) {
        throw new Error(t('errors.default'));
      }

      await uploadLogoAsync({ file, previewUrl });
    },
    [validateFile, uploadLogoAsync, options.clinicId, t]
  );

  const canUpload = Boolean(options.clinicId);

  const accept = useMemo(() => [...allowedTypes].join(','), [allowedTypes]);

  return {
    accept,
    uploadLogo,
    validateFile,
    isUploading,
    canUpload
  };
}
