import { useMemo, useRef } from 'react';

interface PaginationMeta {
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

const emptyPaginated = <TItem>(): PaginatedListResponse<TItem> => ({
  data: [],
  meta: {
    total: 0,
    page: 1,
    limit: 100,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  }
});

export function useResolvedPaginatedQueryData<TItem>(
  data: PaginatedListResponse<TItem> | undefined,
  isLoading: boolean,
  enabled: boolean,
  isError = false
): PaginatedListResponse<TItem> {
  const lastRef = useRef<PaginatedListResponse<TItem> | undefined>(undefined);

  return useMemo(() => {
    if (!enabled) {
      lastRef.current = undefined;
    } else if (data != null) {
      lastRef.current = data;

      return data;
    } else if ((isLoading || isError) && lastRef.current) {
      return lastRef.current;
    }

    return emptyPaginated<TItem>();
  }, [data, enabled, isError, isLoading]);
}
