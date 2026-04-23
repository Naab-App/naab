import { useMemo, useRef } from 'react';
import {
  type PaginatedListResponse,
  createEmptyPaginatedResponse
} from '@/lib/convex/paginated-list-helpers';

/**
 * While a list query is refetching, `data` can be undefined briefly even with
 * `placeholderData`. Avoid substituting an empty paginated shell (which makes
 * DataTable think there are zero rows) by holding the last resolved response.
 */
export function useResolvedPaginatedQueryData<TItem>(
  data: PaginatedListResponse<TItem> | undefined,
  isFetching: boolean,
  enabled: boolean
): PaginatedListResponse<TItem> {
  const lastRef = useRef<PaginatedListResponse<TItem> | undefined>(undefined);

  const resolved = useMemo(() => {
    if (!enabled) {
      lastRef.current = undefined;

      return createEmptyPaginatedResponse<TItem>();
    }
    if (data != null) {
      lastRef.current = data;

      return data;
    }
    if (isFetching && lastRef.current != null) {
      return lastRef.current;
    }

    return createEmptyPaginatedResponse<TItem>();
  }, [data, enabled, isFetching]);

  return resolved;
}
