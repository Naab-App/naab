import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { api as convexApi } from '@/lib/convex/api';
import type { FamilyTabFilter } from '@/schemas/routes/_app/families';
import { useSearch } from '@tanstack/react-router';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useFamilies } from '@/hooks/pages/_app/families';
import { getFamilyFilterFields } from '@/constants/pages/_app/families/filter-fields';
import { serializeBackendRuleFilter } from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping = {
  name: 'name',
  headPatientName: 'headPatientName',
  memberCount: 'memberCount'
};

const FAMILIES_CONVEX_MAX_LIMIT = 100;

const DEFAULT_TAB_FILTER: FamilyTabFilter = 'all';

function familiesTabToParams(
  tab: FamilyTabFilter
): Record<string, unknown> {
  if (tab === 'single') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'memberCount',
        operator: 'eq',
        value: 1
      })
    };
  }
  if (tab === 'multiple') {
    return {
      filter: serializeBackendRuleFilter({
        field: 'memberCount',
        operator: 'gt',
        value: 1
      })
    };
  }

  return {};
}

export type FamiliesPageResultHook = ReturnType<typeof useFamiliesPage>;

export function useFamiliesPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const filterFields = useMemo(() => getFamilyFilterFields(t), [t]);

  const tablePage = useTablePageQuery({
    route: { to: '/families' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    filterFields,
    feature: 'families',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: convexApi.families.list,
    tabToParams: familiesTabToParams,
    extraParams: {
      page: 1,
      limit: FAMILIES_CONVEX_MAX_LIMIT,
      sortOrder: 'asc'
    }
  });

  const families = useFamilies({
    familiesData: tablePage.data.data,
    isLoading: tablePage.isLoading,
    isFetching: false,
    tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange
  });

  return {
    families,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    tableSort: tablePage.tableSort
  };
}
