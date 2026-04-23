import type { PaginatedResponseMeta } from './api-helpers';

export { DEFAULT_INFINITE_LIMIT } from '@/constants/common/infinite-query';

export function getNextPageParam<T extends { meta: PaginatedResponseMeta }>(
  lastPage: T
): number | undefined {
  return lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined;
}
