import { useCallback, useMemo, useState } from 'react';
import { hooks as uploadsHooks } from '@/lib/convex/data/uploads';
import type {
  GenerateUploadUrlRequest,
  GenerateUploadUrlResponse,
  UploadCategory
} from '@/lib/convex/data/uploads';
import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE } from '@naab/shared/uploads';
import { useTranslation } from 'react-i18next';
import { formatBytesAsMbLabel } from '@/utils/common/format-file-size';

interface UseImageUploadValidationOptions {
  invalidTypeKey: string;
  fileTooLargeKey: string;
}

export function useImageUploadValidation(
  options: UseImageUploadValidationOptions
) {
  const { t } = useTranslation();
  const uploadConfig = uploadsHooks.useUploadConfig();

  const allowedTypes: string[] = uploadConfig.data?.allowedImageTypes ?? [
    ...ALLOWED_IMAGE_TYPES
  ];
  const maxImageSize = uploadConfig.data?.maxImageSize ?? MAX_IMAGE_SIZE;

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

interface OptimisticRollback {
  rollback: () => void;
}

interface UseManagedImageUploadOptions<TSaveResult> {
  entityId: string;
  category: UploadCategory;
  validationKeys: UseImageUploadValidationOptions;
  getUploadOptimistic: (previewUrl: string) => OptimisticRollback;
  getDeleteOptimistic: () => OptimisticRollback;
  saveImage: (args: { storageId: string }) => Promise<TSaveResult>;
  removeImage: () => Promise<unknown>;
  getImageUrl: (result: TSaveResult) => string | null | undefined;
}

export function useManagedImageUpload<TSaveResult>(
  options: UseManagedImageUploadOptions<TSaveResult>
) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { accept, validateFile } = useImageUploadValidation(
    options.validationKeys
  );
  const generateUploadUrl = uploadsHooks.useGenerateUploadUrl();

  const upload = useCallback(
    async (file: File, previewUrl: string) => {
      if (!options.entityId) {
        throw new Error(t('errors.default'));
      }

      setIsUploading(true);
      const optimisticUpdate = options.getUploadOptimistic(previewUrl);

      try {
        return await uploadImageAsset({
          file,
          category: options.category,
          validateFile,
          generateUploadUrl: generateUploadUrl.mutateAsync,
          saveImage: options.saveImage,
          getImageUrl: options.getImageUrl
        });
      } catch (error) {
        optimisticUpdate.rollback();
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    [
      generateUploadUrl.mutateAsync,
      options.category,
      options.entityId,
      options.getImageUrl,
      options.getUploadOptimistic,
      options.saveImage,
      t,
      validateFile
    ]
  );

  const deleteImage = useCallback(async () => {
    if (!options.entityId) {
      throw new Error(t('errors.default'));
    }

    setIsDeleting(true);
    const optimisticUpdate = options.getDeleteOptimistic();

    try {
      await options.removeImage();
    } catch (error) {
      optimisticUpdate.rollback();
      throw error;
    } finally {
      setIsDeleting(false);
    }
  }, [options.entityId, options.getDeleteOptimistic, options.removeImage, t]);

  return {
    accept,
    validateFile,
    upload,
    deleteImage,
    isUploading,
    isDeleting,
    canUpload: !!options.entityId
  };
}
