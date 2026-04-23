import { useCallback, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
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

interface ClinicLogoUploadPropsHook {
  clinicId: string;
}

export function useClinicLogoUpload(props: ClinicLogoUploadPropsHook) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const uploadConfig = useQuery(
    convexApi.uploads.getConfig,
    authedQuerySkip ? 'skip' : {}
  );
  const generateUploadUrl = useMutation(
    convexApi.uploads.generateUploadUrl
  );
  const saveClinicLogo = useMutation(convexApi.uploads.saveClinicLogo);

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
    async (file: File, _previewUrl: string) => {
      const validationMessage = validateFile(file);
      if (validationMessage) {
        throw new Error(validationMessage);
      }

      if (!props.clinicId) {
        throw new Error(t('errors.default'));
      }

      if (!convexClient) {
        throw new Error('Convex client is not configured');
      }

      setIsUploading(true);
      try {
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
      } finally {
        setIsUploading(false);
      }
    },
    [generateUploadUrl, props.clinicId, saveClinicLogo, t, validateFile]
  );

  const canUpload = Boolean(props.clinicId);

  const accept = useMemo(() => [...allowedTypes].join(','), [allowedTypes]);

  return {
    accept,
    uploadLogo,
    validateFile,
    isUploading,
    canUpload
  };
}
