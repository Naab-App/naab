import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery
} from '@tanstack/react-query';
import { keys } from './keys';
import { functions } from './requests';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from './types';

export const hooks = {
  useUploadConfig: (
    options?: Omit<
      UseQueryOptions<UploadConfigResponse, Error>,
      'queryKey' | 'queryFn'
    >
  ) => {
    return useQuery({
      queryKey: keys.config,
      queryFn: functions.getUploadConfig,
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
      mutationKey: keys.presigned,
      mutationFn: functions.getPresignedUploadUrl,
      ...options
    });
  },
  useDeleteFile: (
    options?: UseMutationOptions<void, Error, DeleteFileInput>
  ) => {
    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteFile,
      ...options
    });
  }
};

export const uploads = hooks;
