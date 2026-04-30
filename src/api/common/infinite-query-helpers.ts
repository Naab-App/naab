import type { PaginatedResponseMeta } from './api-helpers';

export const DEFAULT_INFINITE_LIMIT = 10;

export function getNextPageParam<T extends { meta: PaginatedResponseMeta }>(
  lastPage: T
): number | undefined {
  return lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined;
}
