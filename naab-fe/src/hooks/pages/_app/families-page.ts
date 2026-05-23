import { useMemo } from 'react';
import { familyListPageQuery } from '@/lib/convex/data/families';
import type { FamilyListItem } from '@/lib/convex/data/families/types';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { pickTablePageChrome } from '@/hooks/common/table-page-chrome';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import {
  FAMILIES_COLUMN_SORT_MAPPING,
  FAMILIES_CONVEX_MAX_LIMIT,
  FAMILIES_DEFAULT_TAB_FILTER,
  familiesTabToParams
} from '@/hooks/pages/_app/families-page-params';
import { buildFamiliesColumns, useFamilies } from '@/hooks/pages/_app/families';

export type FamiliesPageResultHook = ReturnType<typeof useFamiliesPage>;

export function useFamiliesPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/families' });
  const columns = useMemo(() => buildFamiliesColumns(t), [t]);

  const tablePage = useTablePageQuery({
    route: { to: '/families' },
    defaultTab: FAMILIES_DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: columns as ColumnDef<FamilyListItem, unknown>[],
    feature: 'families',
    columnSortMapping: FAMILIES_COLUMN_SORT_MAPPING,
    query: familyListPageQuery,
    tabToParams: familiesTabToParams,
    extraParams: {
      page: 1,
      limit: FAMILIES_CONVEX_MAX_LIMIT,
      sortOrder: 'asc'
    },
    sourceScopeParams: {
      sortOrder: 'asc'
    }
  });

  const families = useFamilies({
    familiesData: tablePage.data.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
  });

  return {
    families,
    ...pickTablePageChrome(tablePage)
  };
}
