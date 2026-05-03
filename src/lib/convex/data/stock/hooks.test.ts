import { api as convexApi } from '@/lib/convex/api';
import { describe, expect, test } from 'bun:test';
import { getFunctionName } from 'convex/server';
import { isStockConvexQueryKey } from './hooks';

describe('stock convex cache helpers', () => {
  test('matches stock query keys regardless of their params', () => {
    expect(
      isStockConvexQueryKey([
        'convexQuery',
        getFunctionName(convexApi.stockItems.listPageForActiveClinic),
        { branchId: 'branch-1', page: 1 }
      ])
    ).toBe(true);
    expect(
      isStockConvexQueryKey([
        'convexQuery',
        getFunctionName(convexApi.stockItems.getBranchStocksForActiveClinic),
        { stockItemId: 'stock-1' }
      ])
    ).toBe(true);
  });

  test('ignores non-stock query keys', () => {
    expect(
      isStockConvexQueryKey(['convexQuery', 'patients:list', { page: 1 }])
    ).toBe(false);
    expect(isStockConvexQueryKey(['stock', 'list'])).toBe(false);
  });
});
