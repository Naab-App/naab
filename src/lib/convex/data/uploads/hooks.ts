import { api as convexApi } from '@/lib/convex/api';
import {
  applyCurrentUserImageToCache,
  syncClinicLogoUploadToCache
} from '@/lib/convex/cache-updates';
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
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { castConvexArgs } from '@/lib/convex/ids';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAction } from 'convex/react';
import type { FunctionArgs } from 'convex/server';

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
    const generateUploadUrl = useAction(convexApi.uploads.generateUploadUrl);

    return useConvexMutationRequest({
      mutation: (body: PresignedUploadInput) =>
        generateUploadUrl(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.generateUploadUrl>
          >({
            category: body.category,
            contentType: body.contentType ?? 'application/octet-stream',
            ...(body.entityId !== undefined && body.entityId !== ''
              ? { patientId: body.entityId }
              : {})
          })
        ),
      ...options
    });
  },

  useDeleteFile: (
    options?: MutationCallbacks<DeleteFileResponse, DeleteFileInput, void>
  ) => {
    const deleteFile = useAction(convexApi.uploads.deleteFile);

    return useConvexMutationRequest({
      mutation: (body: DeleteFileInput) =>
        deleteFile(
          castConvexArgs<FunctionArgs<typeof convexApi.uploads.deleteFile>>(
            body
          )
        ),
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
    const generateUploadUrl = useAction(convexApi.uploads.generateUploadUrl);

    return useConvexMutationRequest({
      mutation: (body: GenerateUploadUrlRequest) =>
        generateUploadUrl(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.generateUploadUrl>
          >(body)
        ),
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
    const queryClient = useQueryClient();
    const saveCurrentUserAvatar = useAction(
      convexApi.uploads.saveCurrentUserAvatar
    );

    return useConvexMutationRequest({
      mutation: (body: SaveCurrentUserAvatarRequest) =>
        saveCurrentUserAvatar(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.saveCurrentUserAvatar>
          >(body)
        ),
      ...options,
      onSuccess: async (data, variables, context) => {
        applyCurrentUserImageToCache(
          queryClient,
          data.imageUrl === null ? undefined : data.imageUrl
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRemoveCurrentUserAvatar: (
    options?: MutationCallbacks<
      RemoveCurrentUserAvatarResponse,
      RemoveCurrentUserAvatarRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const removeCurrentUserAvatar = useAction(
      convexApi.uploads.removeCurrentUserAvatar
    );

    return useConvexMutationRequest({
      mutation: (body: RemoveCurrentUserAvatarRequest) =>
        removeCurrentUserAvatar(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.removeCurrentUserAvatar>
          >(body)
        ),
      ...options,
      onSuccess: async (data, variables, context) => {
        applyCurrentUserImageToCache(
          queryClient,
          data.imageUrl === null ? undefined : data.imageUrl
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useSaveClinicLogo: (
    options?: MutationCallbacks<
      SaveClinicLogoResponse,
      SaveClinicLogoRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const saveClinicLogo = useAction(convexApi.uploads.saveClinicLogo);

    return useConvexMutationRequest({
      mutation: (body: SaveClinicLogoRequest) =>
        saveClinicLogo(
          castConvexArgs<FunctionArgs<typeof convexApi.uploads.saveClinicLogo>>(
            body
          )
        ),
      ...options,
      onSuccess: async (data, variables, context) => {
        await syncClinicLogoUploadToCache(queryClient, data.logoUrl);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useRemoveClinicLogo: (
    options?: MutationCallbacks<
      RemoveClinicLogoResponse,
      RemoveClinicLogoRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const removeClinicLogo = useAction(convexApi.uploads.removeClinicLogo);

    return useConvexMutationRequest({
      mutation: (body: RemoveClinicLogoRequest) =>
        removeClinicLogo(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.removeClinicLogo>
          >(body)
        ),
      ...options,
      onSuccess: async (data, variables, context) => {
        await syncClinicLogoUploadToCache(
          queryClient,
          data.logoUrl === null ? null : data.logoUrl
        );
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useSavePatientPhoto: (
    options?: MutationCallbacks<
      SavePatientPhotoResponse,
      SavePatientPhotoRequest,
      void
    >
  ) => {
    const savePatientPhoto = useAction(convexApi.uploads.savePatientPhoto);

    return useConvexMutationRequest({
      mutation: (body: SavePatientPhotoRequest) =>
        savePatientPhoto(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.savePatientPhoto>
          >(body)
        ),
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
    const removePatientPhoto = useAction(convexApi.uploads.removePatientPhoto);

    return useConvexMutationRequest({
      mutation: (body: RemovePatientPhotoRequest) =>
        removePatientPhoto(
          castConvexArgs<
            FunctionArgs<typeof convexApi.uploads.removePatientPhoto>
          >(body)
        ),
      ...options
    });
  }
};

export const uploads = hooks;
