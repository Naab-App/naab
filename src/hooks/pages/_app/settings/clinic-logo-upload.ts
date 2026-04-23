import { useCallback, useMemo } from 'react';
import type { GetActiveClinicResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { api } from '@/lib/convex/live-data';
import { clinicsKeys } from '@/lib/convex/live-data/clinics/keys';
import { useMutation, useQueryClient } from '@/lib/convex/live-state';
import { useMutation as useConvexMutation } from 'convex/react';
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

export function useClinicLogoUpload(options: UseClinicLogoUploadOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const generateUploadUrl = useConvexMutation(
    convexApi.uploads.generateUploadUrl
  );
  const saveClinicLogo = useConvexMutation(convexApi.uploads.saveClinicLogo);

  const uploadMutation = useMutation<
    { logoUrl: string },
    unknown,
    UploadLogoVariables
  >({
    mutationKey: ['clinics', 'logo', options.clinicId],
    mutationFn: async ({ file }: UploadLogoVariables) => {
      if (!convexClient) {
        throw new Error('Convex client is not configured');
      }

      const { uploadUrl } = await generateUploadUrl({
        category: 'organization-logo'
      });
      const storageId = await uploadFileToConvexStorage(
        uploadUrl,
        file,
        file.type || 'application/octet-stream'
      );
      const result = await saveClinicLogo({ storageId });
      const logoUrl = result.logoUrl;
      if (!logoUrl) {
        throw new Error('No logo URL returned');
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
