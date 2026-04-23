export interface LegacyDataHookOptions<TData> {
  enabled?: boolean;
  placeholderData?:
    | TData
    | ((previousData: TData | undefined) => TData | undefined);
  refetchInterval?: number | false;
  refetchOnWindowFocus?: boolean;
  refetchOnReconnect?: boolean | 'always';
  refetchOnMount?: boolean | 'always';
  staleTime?: number;
  gcTime?: number;
}

/** Replaces @tanstack/react-query `keepPreviousData` for placeholderData. */
export function keepPreviousData<TData>(
  previousData: TData | undefined
): TData | undefined {
  return previousData;
}
