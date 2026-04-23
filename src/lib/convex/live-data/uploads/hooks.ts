import { type UseMutationOptions, useMutation } from '@/lib/convex/live-state';

import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery as useConvexQuery } from 'convex/react';
import { keys } from './keys';
import { functions } from './requests';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from '../common/api-types';

export const hooks = {
  useUploadConfig: (options?: {
    enabled?: boolean;
  }): {
    data: UploadConfigResponse | undefined;
    isLoading: boolean;
    isFetching: boolean;
  } => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const enabled = options?.enabled ?? true;
    const query = useConvexQuery(
      convexApi.uploads.getConfig,
      enabled && !convexAuthedQuerySkip ? {} : 'skip'
    );
    const isLoading =
      enabled &&
      (convexAuthedQuerySkip ||
        (query === undefined && !convexAuthedQuerySkip));

    return {
      data: query,
      isLoading,
      isFetching: isLoading
    };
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
