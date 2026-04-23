import { useRef } from 'react';

interface UseRetainedQueryResultOptions<TData> {
  query: TData | undefined;
  enabled: boolean;
  keepPrevious?: boolean;
  isBaseLoading?: boolean;
}

export function useRetainedQueryResult<TData>({
  query,
  enabled,
  keepPrevious = false,
  isBaseLoading = false
}: UseRetainedQueryResultOptions<TData>): {
  data: TData | undefined;
  isLoading: boolean;
} {
  const previousDataRef = useRef<TData | undefined>(undefined);

  if (query !== undefined) {
    previousDataRef.current = query;
  }

  const data =
    query !== undefined
      ? query
      : keepPrevious
        ? previousDataRef.current
        : undefined;
  const isLoading =
    enabled && (isBaseLoading || (query === undefined && data === undefined));

  return {
    data,
    isLoading
  };
}
