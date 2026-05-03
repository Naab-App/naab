import { describe, expect, test } from 'bun:test';
import { resolveClientFilteredData } from '@/hooks/common/data-table';

interface TestRow {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  score: number;
}

const rows: TestRow[] = [
  { id: 'active-low', name: 'Alpha', status: 'active', score: 5 },
  { id: 'active-high', name: 'Beta', status: 'active', score: 20 },
  { id: 'inactive-high', name: 'Gamma', status: 'inactive', score: 30 }
];

describe('resolveClientFilteredData', () => {
  test('narrows rows by the active tab before applying advanced filters', () => {
    const filteredByAdvancedFilter: string[][] = [];
    const result = resolveClientFilteredData({
      data: rows,
      tabs: {
        field: 'status',
        tabs: []
      },
      tabFilter: 'active',
      skipClientTabFilter: false,
      advancedFilterData: (data) => {
        filteredByAdvancedFilter.push(data.map((row) => row.id));

        return data.filter((row) => row.score > 10);
      },
      searchFields: [],
      searchQuery: '',
      skipClientSearch: false
    });

    expect(filteredByAdvancedFilter).toEqual([['active-low', 'active-high']]);
    expect(result.map((row) => row.id)).toEqual(['active-high']);
  });

  test('recalculates advanced filters when the active tab changes', () => {
    const activeRows = resolveClientFilteredData({
      data: rows,
      tabs: {
        field: 'status',
        tabs: []
      },
      tabFilter: 'active',
      skipClientTabFilter: false,
      advancedFilterData: (data) => data.filter((row) => row.score > 10),
      searchFields: [],
      searchQuery: '',
      skipClientSearch: false
    });
    const inactiveRows = resolveClientFilteredData({
      data: rows,
      tabs: {
        field: 'status',
        tabs: []
      },
      tabFilter: 'inactive',
      skipClientTabFilter: false,
      advancedFilterData: (data) => data.filter((row) => row.score > 10),
      searchFields: [],
      searchQuery: '',
      skipClientSearch: false
    });

    expect(activeRows.map((row) => row.id)).toEqual(['active-high']);
    expect(inactiveRows.map((row) => row.id)).toEqual(['inactive-high']);
  });
});
