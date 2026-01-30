import { useState } from 'react';

import { api } from '@/api';

interface UseStockFormImageParams {
  currentImageUrl: string;
  onImageChange: (url: string) => void;
}

export function useStockFormImage(params: UseStockFormImageParams) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const presignedUrlMutation = api.uploads.usePresignedUploadUrl();

  const handleUpload = async (file: File, _previewUrl: string) => {
    setIsUploading(true);
    try {
      const result = await presignedUrlMutation.mutateAsync({
        category: 'document',
        fileName: file.name,
        contentType: file.type
      });

      // Upload to presigned URL
      await fetch(result.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type
        }
      });

      params.onImageChange(result.publicUrl);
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
      params.onImageChange('');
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
