import {
  type UseMutationOptions,
  useMutation
} from '@/lib/convex/mutation-state';

import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { functions } from '@/lib/convex/data/requests/uploads';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from '@/lib/convex/api';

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
      mutationKey: ['uploads', 'presigned'] as const,
      mutationFn: functions.getPresignedUploadUrl,
      ...options
    });
  },
  useDeleteFile: (
    options?: UseMutationOptions<void, Error, DeleteFileInput>
  ) => {
    return useMutation({
      mutationKey: ['uploads', 'delete'] as const,
      mutationFn: functions.deleteFile,
      ...options
    });
  }
};

export const uploads = hooks;
