import { type UseMutationOptions, useMutation } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult
} from './types';

export const hooks = {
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
