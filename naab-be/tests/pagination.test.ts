import { describe, expect, test } from 'vitest';
import {
  buildWindowedMeta,
  pageWindowOffset,
  pageWindowReadLimit,
} from '../convex/lib/pagination';

describe('windowed pagination', () => {
  test('pageWindowReadLimit reads one sentinel row past the page', () => {
    expect(pageWindowReadLimit(1, 10)).toBe(11);
    expect(pageWindowReadLimit(3, 20)).toBe(61);
    expect(pageWindowOffset(3, 20)).toBe(40);
  });

  test('buildWindowedMeta exposes hasNextPage without overstating totalPages', () => {
    const meta = buildWindowedMeta(21, 1, 10);

    expect(meta).toMatchObject({
      page: 1,
      limit: 10,
      hasNextPage: true,
      hasPrevPage: false,
      total: 11,
    });
    expect(meta.totalPages).toBe(2);
  });

  test('buildWindowedMeta marks the final page when the window is exhausted', () => {
    const meta = buildWindowedMeta(25, 3, 10);

    expect(meta).toMatchObject({
      page: 3,
      limit: 10,
      hasNextPage: false,
      hasPrevPage: true,
      total: 25,
      totalPages: 3,
    });
  });

  test('buildWindowedMeta keeps advancing pages while more rows exist beyond the bound', () => {
    const pageTwo = buildWindowedMeta(21, 2, 10);

    expect(pageTwo.hasNextPage).toBe(true);
    expect(pageTwo.totalPages).toBe(3);
    expect(pageTwo.total).toBe(21);
  });
});
