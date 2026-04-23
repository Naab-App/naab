import { useCallback, useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { uploadFileToConvexStorage } from '@/lib/convex/convex-storage-upload';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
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

function formatMaxSize(bytes: number) {
  const sizeMb = bytes / 1024 / 1024;

  return sizeMb % 1 === 0 ? `${sizeMb}` : sizeMb.toFixed(1);
}

interface UseImageUploadValidationOptions {
  invalidTypeKey: string;
  fileTooLargeKey: string;
}

type UploadCategory =
  | 'organization-logo'
  | 'patient-photo'
  | 'stock-image'
  | 'user-avatar';

export function useImageUploadValidation(
  options: UseImageUploadValidationOptions
) {
  const { t } = useTranslation();
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const uploadConfig = useQuery(
    convexApi.uploads.getConfig,
    authedQuerySkip ? 'skip' : {}
  );

  const allowedTypes =
    uploadConfig?.allowedImageTypes ?? FALLBACK_ALLOWED_IMAGE_TYPES;
  const maxImageSize = uploadConfig?.maxImageSize ?? FALLBACK_MAX_IMAGE_SIZE;

  const validateFile = useCallback(
    (file: File) => {
      if (!file.type || !allowedTypes.includes(file.type)) {
        return t(options.invalidTypeKey, {
          types: [...allowedTypes].join(', ')
        });
      }

      if (file.size > maxImageSize) {
        return t(options.fileTooLargeKey, {
          size: formatMaxSize(maxImageSize)
        });
      }

      return null;
    },
    [
      allowedTypes,
      maxImageSize,
      options.fileTooLargeKey,
      options.invalidTypeKey,
      t
    ]
  );

  const accept = useMemo(() => allowedTypes.join(','), [allowedTypes]);

  return {
    accept,
    validateFile
  };
}

interface UploadImageAssetOptions<Result> {
  file: File;
  category: UploadCategory;
  validateFile: (file: File) => string | null;
  generateUploadUrl: (args: { category: UploadCategory }) => Promise<{
    uploadUrl: string;
  }>;
  saveImage: (args: { storageId: string }) => Promise<Result>;
  getImageUrl: (result: Result) => string | null | undefined;
}

export async function uploadImageAsset<Result>(
  options: UploadImageAssetOptions<Result>
) {
  const validationMessage = options.validateFile(options.file);
  if (validationMessage) {
    throw new Error(validationMessage);
  }

  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  const { uploadUrl } = await options.generateUploadUrl({
    category: options.category
  });
  const storageId = await uploadFileToConvexStorage(
    uploadUrl,
    options.file,
    options.file.type || 'application/octet-stream'
  );
  const result = await options.saveImage({ storageId });
  const imageUrl = options.getImageUrl(result);
  if (!imageUrl) {
    throw new Error('No image URL returned');
  }

  await preloadImage(imageUrl);
}
