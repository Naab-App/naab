import type { ListMeta } from './listing';

export function pageWindowOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}

export function pageWindowReadLimit(page: number, limit: number): number {
  return page * limit + 1;
}

/**
 * Builds list meta from a capped window read (`take(page * limit + 1)`).
 * `total` is a lower bound only — do not use it for page counts or "has more".
 * Use `hasNextPage` and `totalPages` (minimum known pages) for navigation instead.
 */
export function buildWindowedMeta(
  loadedRows: number,
  page: number,
  limit: number
): ListMeta {
  const offset = pageWindowOffset(page, limit);
  const pageRows = Math.max(0, Math.min(limit, loadedRows - offset));
  const hasNextPage = loadedRows > offset + pageRows;
  const totalLowerBound = offset + pageRows + (hasNextPage ? 1 : 0);
  const knownPageCount = page + (hasNextPage ? 1 : 0);

  return {
    total: totalLowerBound,
    page,
    limit,
    totalPages: Math.max(knownPageCount, 1),
    hasNextPage,
    hasPrevPage: page > 1,
  };
}
