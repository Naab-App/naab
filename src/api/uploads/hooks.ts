import { useMutation, useQuery, type UseMutationOptions, type UseQueryOptions } from '@tanstack/react-query';

import { uploadsKeys } from './keys';
import { deleteFileFn, getPresignedUploadUrlFn, getUploadConfigFn } from './requests';
import type { DeleteFileInput, PresignedUploadInput, PresignedUploadResult, StorageConfigResponse } from './types';

const STALE_TIME = 1000 * 60 * 30;

export const uploads = {
  useUploadConfig: (
    options?: UseQueryOptions<StorageConfigResponse, Error>
  ) => {
    return useQuery({
      queryKey: uploadsKeys.config(),
      queryFn: getUploadConfigFn,
      staleTime: STALE_TIME,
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
  useDeleteFile: (options?: UseMutationOptions<void, Error, DeleteFileInput>) => {
    return useMutation({
      mutationKey: uploadsKeys.delete,
      mutationFn: deleteFileFn,
      ...options
    });
  }
};
