import type { ListMeta } from './listing';

export function pageWindowOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}

/** Rows to read for page `page`: through the page plus one sentinel. */
export function pageWindowReadLimit(page: number, limit: number): number {
  return page * limit + 1;
}

/** Meta from `take(pageWindowReadLimit)` — `total` is a lower bound only. */
export function buildWindowedMeta(
  loadedRows: number,
  page: number,
  limit: number
): ListMeta {
  const pageEnd = Math.min(loadedRows, page * limit);
  const hasNextPage = loadedRows > page * limit;

  return {
    total: pageEnd + (hasNextPage ? 1 : 0),
    page,
    limit,
    totalPages: page + (hasNextPage ? 1 : 0),
    hasNextPage,
    hasPrevPage: page > 1,
  };
}
