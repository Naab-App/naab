import { buildMeta, type ListMeta } from './listing';

export function pageWindowOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}

export function pageWindowReadLimit(page: number, limit: number): number {
  return page * limit + 1;
}

export function buildWindowedMeta(
  loadedRows: number,
  page: number,
  limit: number
): ListMeta {
  const offset = pageWindowOffset(page, limit);
  const pageRows = Math.max(0, Math.min(limit, loadedRows - offset));
  const hasNextPage = loadedRows > offset + pageRows;
  const totalLowerBound = offset + pageRows + (hasNextPage ? 1 : 0);

  return buildMeta(totalLowerBound, page, limit);
}
