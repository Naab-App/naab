import { useCallback, useMemo } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import type {
  GenerateUploadUrlRequest,
  GenerateUploadUrlResponse,
  UploadCategory
} from '@/lib/convex/data/uploads';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { useTranslation } from 'react-i18next';
import { formatBytesAsMbLabel } from '@/utils/common/format-file-size';

const FALLBACK_MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const FALLBACK_ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
];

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
          size: formatBytesAsMbLabel(maxImageSize)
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

  const { uploadUrl, storageId, uploadHeaders } =
    await options.generateUploadUrl({
      category: options.category,
      contentType: options.file.type || 'application/octet-stream'
    });
  await uploadFileToS3PresignedUrl(
    uploadUrl,
    options.file,
    options.file.type || 'application/octet-stream',
    uploadHeaders
  );
  const result = await options.saveImage({ storageId });
  const imageUrl = options.getImageUrl(result);
  if (!imageUrl) {
    throw new Error('No image URL returned');
  }

  return imageUrl;
}
