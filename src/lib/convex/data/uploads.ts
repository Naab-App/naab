import { api as convexApi } from '@/lib/convex/api';
import type {
  DeleteFileInput,
  PresignedUploadInput,
  PresignedUploadResult,
  UploadConfigResponse
} from '@/lib/convex/api';
import type { AsyncRequestListenerOptions } from '@/lib/convex/async-request';
import { useAsyncRequest } from '@/lib/convex/async-request';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import { functions } from '@/lib/convex/data/requests/uploads';

export const hooks = {
  useUploadConfig: (options?: {
    enabled?: boolean;
  }): {
    data: UploadConfigResponse | undefined;
    isLoading: boolean;
  } => {
    const enabled = options?.enabled ?? true;
    const query = useConvexQuery(
      convexApi.uploads.getConfig,
      enabled ? {} : 'skip'
    );
    const isLoading = enabled && query === undefined;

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
