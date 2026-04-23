import type { PaginationMeta } from '@/lib/convex/api';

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
