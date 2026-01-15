import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery
} from '@tanstack/react-query';

import { uploadsKeys } from './keys';
import {
  deleteFileFn,
  getPresignedUploadUrlFn,
  getUploadConfigFn
} from './requests';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  StorageConfigResponse
} from './types';

export const uploads = {
  useUploadConfig: (
    options?: UseQueryOptions<StorageConfigResponse, Error>
  ) => {
    return useQuery({
      queryKey: uploadsKeys.config(),
      queryFn: getUploadConfigFn,
      ...options
    });
  },
  usePresignedUploadUrl: (
    options?: UseMutationOptions<
      PresignedUploadResult,
      Error,
      PresignedUploadInput
    >
  ) => {
    return useMutation({
      mutationKey: uploadsKeys.presigned,
      mutationFn: getPresignedUploadUrlFn,
      ...options
    });
  },
  useDeleteFile: (
    options?: UseMutationOptions<void, Error, DeleteFileInput>
  ) => {
    return useMutation({
      mutationKey: uploadsKeys.delete,
      mutationFn: deleteFileFn,
      ...options
    });
  }
};
