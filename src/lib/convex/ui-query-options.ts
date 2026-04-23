import type { FunctionReturnType } from 'convex/server';

import { api } from '@/lib/convex/convex-server-api';

/** Default list pagination meta shape from Convex `buildMeta` (via a canonical list query). */
type CanonicalList = FunctionReturnType<typeof api.patients.list>;
export type ConvexListMeta = CanonicalList['meta'];

export interface ConvexDataHookOptions<TData> {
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

export function keepPreviousData<TData>(
  previousData: TData | undefined
): TData | undefined {
  return previousData;
}

export interface PaginatedResponse<TData> {
  data: TData[];
  meta: ConvexListMeta;
}
