import { useMemo } from 'react';
import { allergyListQuery } from '@/lib/convex/data/allergies';
import type {
  AllergyListItem,
  AllergySortBy,
  GetAllergiesQueryParams
} from '@/lib/convex/data/allergies/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  buildAllergiesColumns,
  useAllergies
} from '@/hooks/pages/_app/allergies';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AllergySortBy> = {
  name: 'name',
  dangerLevel: 'dangerLevel',
  description: 'description'
};

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';

function allergiesTabToParams(
  tab: AllergyTabFilter
): Partial<GetAllergiesQueryParams> {
  if (tab !== 'all') {
    return { dangerLevel: tab };
  }

  return {};
}

export function useAllergiesPage() {
  const { t } = useTranslation();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/allergies'
  });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const columns = useMemo(() => buildAllergiesColumns(t), [t]);

  const activeClinic = clinicHooks.useGetActiveClinicSelection().data;
  const activeClinicParams =
    activeClinic !== undefined && activeClinic !== null
      ? { clinicId: activeClinic.id }
      : undefined;

  const filterColumns = columns as ColumnDef<AllergyListItem, unknown>[];

  const tablePage = useTablePageQuery({
    route: { to: '/allergies' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'allergies',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: allergyListQuery,
    tabToParams: allergiesTabToParams,
    extraParams: activeClinicParams,
    sourceScopeParams: activeClinicParams as Partial<GetAllergiesQueryParams>,
    enabled: activeClinic !== undefined && activeClinic !== null
  });

  const isAllergiesLoading = activeClinic === undefined || tablePage.isLoading;

  const allergies = useAllergies({
    allergiesData: tablePage.data.data,
    isLoading: isAllergiesLoading,
    isFetching: activeClinic === undefined || tablePage.isFetching,
    tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
  });

  useUrlEditIdConsumer({
    to: '/allergies',
    editId,
    items: tablePage.data.data,
    getId: (a) => a.id,
    onConsume: (a) => {
      allergies.allergyDialog.openEditDialog({
        id: a.id,
        name: a.name,
        description: a.description,
        dangerLevel: a.dangerLevel
      });
    }
  });

  const highlight = useUrlHighlight({ to: '/allergies', highlightId });

  return {
    allergies,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    isError: tablePage.isError,
    onRetry: tablePage.refetch,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
