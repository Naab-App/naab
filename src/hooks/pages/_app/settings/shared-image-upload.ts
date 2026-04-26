import { useCallback, useMemo } from 'react';
import { uploadFileToConvexStorage } from '@/lib/convex/storage';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import type {
  GenerateUploadUrlRequest,
  GenerateUploadUrlResponse,
  UploadCategory
} from '@/lib/convex/data/uploads';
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

export function useImageUploadValidation(
  options: UseImageUploadValidationOptions
) {
  const { t } = useTranslation();
  const uploadConfig = uploadsHooks.useUploadConfig();

  const allowedTypes =
    uploadConfig.data?.allowedImageTypes ?? FALLBACK_ALLOWED_IMAGE_TYPES;
  const maxImageSize =
    uploadConfig.data?.maxImageSize ?? FALLBACK_MAX_IMAGE_SIZE;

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
  generateUploadUrl: (
    args: GenerateUploadUrlRequest
  ) => Promise<GenerateUploadUrlResponse>;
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
