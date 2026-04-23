import type { AsyncRequestListenerOptions } from '@/lib/convex/async-request';
import { useAsyncRequest } from '@/lib/convex/async-request';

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
      isLoading
    };
  },

  usePresignedUploadUrl: (
    options?: AsyncRequestListenerOptions<
      PresignedUploadResult,
      Error,
      PresignedUploadInput
    >
  ) => {
    return useAsyncRequest({
      request: functions.getPresignedUploadUrl,
      ...options
    });
  },
  useDeleteFile: (
    options?: AsyncRequestListenerOptions<void, Error, DeleteFileInput>
  ) => {
    return useAsyncRequest({
      request: functions.deleteFile,
      ...options
    });
  }
};

export const uploads = hooks;
