import { useMemo, useRef } from 'react';
import {
  createEmptyPaginatedResponse as createEmptyApiPaginatedResponse,
  type PaginatedResponse,
  type PaginatedResponseMeta
} from '@/api/common/api-helpers';

export type PaginationMeta = PaginatedResponseMeta;

export type PaginatedListResponse<TItem> = PaginatedResponse<TItem>;

export const createEmptyPaginatedResponse = createEmptyApiPaginatedResponse;

export function useResolvedPaginatedQueryData<TItem>(
  data: PaginatedListResponse<TItem> | undefined,
  isLoading: boolean,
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
    if (isLoading && lastRef.current != null) {
      return lastRef.current;
    }

    return createEmptyPaginatedResponse<TItem>();
  }, [data, enabled, isLoading]);

  return resolved;
}
