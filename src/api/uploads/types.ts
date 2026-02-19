import type { paths } from '@/@types/generated/api';

export type UploadConfigResponse =
  paths['/api/v1/uploads/config']['get']['responses']['200']['content']['application/json'];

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
