import { uploadFileToS3PresignedUrl } from '@/lib/convex/storage';
import { hooks as stockHooks } from '@/lib/convex/data/stock';
import { useState } from 'react';

interface StockFormImagePropsHook {
  onImageChange: (value: {
    imageUrl: string;
    imageStorageId: string | null;
  }) => void;
}

export function useStockFormImage(props: StockFormImagePropsHook) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const generateUploadUrl = stockHooks.useGenerateStockUploadUrl();

  const handleUpload = async (file: File, previewUrl: string) => {
    setIsUploading(true);
    try {
      const contentType = file.type || 'application/octet-stream';
      const { uploadUrl, storageId, uploadHeaders } =
        await generateUploadUrl.mutateAsync({
          contentType
        });
      await uploadFileToS3PresignedUrl(
        uploadUrl,
        file,
        contentType,
        uploadHeaders
      );

      props.onImageChange({
        imageUrl: previewUrl,
        imageStorageId: storageId
      });
    } catch (error) {
      console.error('Upload failed:', error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      props.onImageChange({
        imageUrl: '',
        imageStorageId: null
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    isUploading,
    isDeleting,
    handleUpload,
    handleDelete
  };
}

export type StockFormImageHook = ReturnType<typeof useStockFormImage>;
