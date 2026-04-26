import { useMemo, useRef } from 'react';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedListResponse<TItem> {
  data: TItem[];
  meta: PaginationMeta;
}

export function createEmptyPaginatedResponse<TItem>(options?: {
  page?: number;
  limit?: number;
}): PaginatedListResponse<TItem> {
  return {
    data: [],
    meta: {
      total: 0,
      page: options?.page ?? 1,
      limit: options?.limit ?? 100,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false
    }
  };
}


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
