export type UploadCategory = 'patient-photo' | 'organization-logo' | 'document';

export type ImageSize = 'thumbnail' | 'small' | 'medium' | 'large';

export interface UploadImageInput {
  category: UploadCategory;
  entityId?: string;
  generateSizes?: ImageSize[];
}

export interface UploadImageResponse {
  key: string;
  size: number;
  contentType: string;
  sizes?: Record<ImageSize, string>;
}

export interface PresignedUploadInput {
  category: UploadCategory;
  fileName: string;
  contentType: string;
  entityId?: string;
}

export interface PresignedUploadResult {
  uploadUrl: string;
  key: string;
  expiresAt: string;
}

export interface DeleteFileInput {
  key: string;
}

export interface StorageConfigResponse {
  enabled: boolean;
  maxFileSize: number;
  maxImageSize: number;
  allowedImageTypes: string[];
  imageSizes: Record<string, { width: number; height: number }>;
}
