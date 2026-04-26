import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type UploadConfigResponse = FunctionReturnType<
  typeof api.uploads.getConfig
>;

export type GenerateUploadUrlRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.generateUploadUrl>
>;
export type GenerateUploadUrlResponse = FunctionReturnType<
  typeof api.uploads.generateUploadUrl
>;
export type UploadCategory = GenerateUploadUrlRequest['category'];

export type PresignedUploadInput = GenerateUploadUrlRequest & {
  fileName?: string;
  contentType?: string;
  entityId?: string;
};
export type PresignedUploadResult = GenerateUploadUrlResponse;

export type DeleteFileInput = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.deleteFile>
>;
export type DeleteFileResponse = FunctionReturnType<
  typeof api.uploads.deleteFile
>;

export type SaveCurrentUserAvatarRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.saveCurrentUserAvatar>
>;
export type SaveCurrentUserAvatarResponse = FunctionReturnType<
  typeof api.uploads.saveCurrentUserAvatar
>;
export type RemoveCurrentUserAvatarRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.removeCurrentUserAvatar>
>;
export type RemoveCurrentUserAvatarResponse = FunctionReturnType<
  typeof api.uploads.removeCurrentUserAvatar
>;

export type SaveClinicLogoRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.saveClinicLogo>
>;
export type SaveClinicLogoResponse = FunctionReturnType<
  typeof api.uploads.saveClinicLogo
>;
export type RemoveClinicLogoRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.removeClinicLogo>
>;
export type RemoveClinicLogoResponse = FunctionReturnType<
  typeof api.uploads.removeClinicLogo
>;

export type SavePatientPhotoRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.savePatientPhoto>
>;
export type SavePatientPhotoResponse = FunctionReturnType<
  typeof api.uploads.savePatientPhoto
>;
export type RemovePatientPhotoRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.uploads.removePatientPhoto>
>;
export type RemovePatientPhotoResponse = FunctionReturnType<
  typeof api.uploads.removePatientPhoto
>;

export interface UploadsQueryOptions {
  enabled?: boolean;
}
