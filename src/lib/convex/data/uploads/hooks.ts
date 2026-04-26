import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as uploadQueries } from '@/lib/convex/data/uploads/queries';
import type {
  DeleteFileInput,
  DeleteFileResponse,
  GenerateUploadUrlRequest,
  GenerateUploadUrlResponse,
  PresignedUploadInput,
  PresignedUploadResult,
  RemoveClinicLogoRequest,
  RemoveClinicLogoResponse,
  RemoveCurrentUserAvatarRequest,
  RemoveCurrentUserAvatarResponse,
  RemovePatientPhotoRequest,
  RemovePatientPhotoResponse,
  SaveClinicLogoRequest,
  SaveClinicLogoResponse,
  SaveCurrentUserAvatarRequest,
  SaveCurrentUserAvatarResponse,
  SavePatientPhotoRequest,
  SavePatientPhotoResponse,
  UploadConfigResponse,
  UploadsQueryOptions
} from '@/lib/convex/data/uploads/types';
import {
  type AsyncRequestListenerOptions,
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery } from '@tanstack/react-query';

export const hooks = {
  useUploadConfig: (options?: UploadsQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...uploadQueries.config(undefined, isEnabled)
    }) as ReturnType<typeof useQuery> & {
      data: UploadConfigResponse | undefined;
    };

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  usePresignedUploadUrl: (
    options?: AsyncRequestListenerOptions<
      PresignedUploadResult,
      Error,
      PresignedUploadInput
    >
  ) => {
    const generateUploadUrl = useConvexMutation(
      convexApi.uploads.generateUploadUrl
    );

    return useConvexMutationRequest({
      mutation: (body: PresignedUploadInput) =>
        generateUploadUrl({ category: body.category }),
      ...options
    });
  },

  useDeleteFile: (
    options?: MutationCallbacks<DeleteFileResponse, DeleteFileInput, void>
  ) => {
    const deleteFile = useConvexMutation(convexApi.uploads.deleteFile);

    return useConvexMutationRequest({
      mutation: (body: DeleteFileInput) => deleteFile(body),
      ...options
    });
  },

  useGenerateUploadUrl: (
    options?: MutationCallbacks<
      GenerateUploadUrlResponse,
      GenerateUploadUrlRequest,
      void
    >
  ) => {
    const generateUploadUrl = useConvexMutation(
      convexApi.uploads.generateUploadUrl
    );

    return useConvexMutationRequest({
      mutation: (body: GenerateUploadUrlRequest) => generateUploadUrl(body),
      ...options
    });
  },

  useSaveCurrentUserAvatar: (
    options?: MutationCallbacks<
      SaveCurrentUserAvatarResponse,
      SaveCurrentUserAvatarRequest,
      void
    >
  ) => {
    const saveCurrentUserAvatar = useConvexMutation(
      convexApi.uploads.saveCurrentUserAvatar
    );

    return useConvexMutationRequest({
      mutation: (body: SaveCurrentUserAvatarRequest) =>
        saveCurrentUserAvatar(body),
      ...options
    });
  },

  useRemoveCurrentUserAvatar: (
    options?: MutationCallbacks<
      RemoveCurrentUserAvatarResponse,
      RemoveCurrentUserAvatarRequest,
      void
    >
  ) => {
    const removeCurrentUserAvatar = useConvexMutation(
      convexApi.uploads.removeCurrentUserAvatar
    );

    return useConvexMutationRequest({
      mutation: (body: RemoveCurrentUserAvatarRequest) =>
        removeCurrentUserAvatar(body),
      ...options
    });
  },

  useSaveClinicLogo: (
    options?: MutationCallbacks<
      SaveClinicLogoResponse,
      SaveClinicLogoRequest,
      void
    >
  ) => {
    const saveClinicLogo = useConvexMutation(convexApi.uploads.saveClinicLogo);

    return useConvexMutationRequest({
      mutation: (body: SaveClinicLogoRequest) => saveClinicLogo(body),
      ...options
    });
  },

  useRemoveClinicLogo: (
    options?: MutationCallbacks<
      RemoveClinicLogoResponse,
      RemoveClinicLogoRequest,
      void
    >
  ) => {
    const removeClinicLogo = useConvexMutation(
      convexApi.uploads.removeClinicLogo
    );

    return useConvexMutationRequest({
      mutation: (body: RemoveClinicLogoRequest) => removeClinicLogo(body),
      ...options
    });
  },

  useSavePatientPhoto: (
    options?: MutationCallbacks<
      SavePatientPhotoResponse,
      SavePatientPhotoRequest,
      void
    >
  ) => {
    const savePatientPhoto = useConvexMutation(
      convexApi.uploads.savePatientPhoto
    );

    return useConvexMutationRequest({
      mutation: (body: SavePatientPhotoRequest) => savePatientPhoto(body),
      ...options
    });
  },

  useRemovePatientPhoto: (
    options?: MutationCallbacks<
      RemovePatientPhotoResponse,
      RemovePatientPhotoRequest,
      void
    >
  ) => {
    const removePatientPhoto = useConvexMutation(
      convexApi.uploads.removePatientPhoto
    );

    return useConvexMutationRequest({
      mutation: (body: RemovePatientPhotoRequest) => removePatientPhoto(body),
      ...options
    });
  }
};

export const uploads = hooks;
