import { describe, expect, test } from 'bun:test';
import {
  resolveDataTableSavedFilterLabel,
  resolveDataTableSavedFilterTabValue,
  resolveDataTableTabs,
  shouldClearSavedFilterOnTabChange
} from '@/components/common/data-table/data-table-page/data-table-tabs';

describe('resolveDataTableSavedFilterLabel', () => {
  test('returns the saved custom filter name for the top filter area', () => {
    expect(
      resolveDataTableSavedFilterLabel({ id: 'filter-1', name: 'QWE' })
    ).toBe('QWE');
  });

  test('ignores missing saved custom filters', () => {
    expect(resolveDataTableSavedFilterLabel(null)).toBeUndefined();
  });

  test('adds the saved custom filter to the page-level tabs', () => {
    expect(
      resolveDataTableTabs({
        tabs: [{ label: 'Recently visited', value: 'recently_visited' }],
        savedFilters: [{ id: 'filter-1', name: 'QWE' }],
        activeSavedFilter: null
      })
    ).toEqual([
      { label: 'Recently visited', value: 'recently_visited' },
      { label: 'QWE', value: 'saved-filter:filter-1' }
    ]);
  });

  test('keeps the active saved custom filter visible before saved filters load', () => {
    expect(
      resolveDataTableTabs({
        tabs: [{ label: 'Recently visited', value: 'recently_visited' }],
        savedFilters: [],
        activeSavedFilter: { id: 'filter-1', name: 'QWE' }
      })
    ).toEqual([
      { label: 'Recently visited', value: 'recently_visited' },
      { label: 'QWE', value: 'saved-filter:filter-1' }
    ]);
  });

  test('does not duplicate the active saved custom filter', () => {
    expect(
      resolveDataTableTabs({
        tabs: [{ label: 'Recently visited', value: 'recently_visited' }],
        savedFilters: [{ id: 'filter-1', name: 'QWE' }],
        activeSavedFilter: { id: 'filter-1', name: 'QWE' }
      })
    ).toEqual([
      { label: 'Recently visited', value: 'recently_visited' },
      { label: 'QWE', value: 'saved-filter:filter-1' }
    ]);
  });

  test('uses a namespaced tab value for saved custom filters', () => {
    expect(
      resolveDataTableSavedFilterTabValue({ id: 'filter-1', name: 'QWE' })
    ).toBe('saved-filter:filter-1');
  });

  test('clears tab-activated saved filters when switching page-level tabs', () => {
    expect(shouldClearSavedFilterOnTabChange('tab')).toBe(true);
    expect(shouldClearSavedFilterOnTabChange('manual')).toBe(false);
    expect(shouldClearSavedFilterOnTabChange(null)).toBe(false);
  });
});
