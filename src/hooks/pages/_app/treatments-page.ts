import { useMemo, useState } from 'react';
import type {
  GetTreatmentsQueryParams,
  TreatmentSortBy
} from '@/lib/convex/data/treatments';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getTreatmentFilterFields } from '@/constants/pages/_app/treatments/filter-fields';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import { useUrlTabFilter } from '@/hooks/common/url-tab-filter';
import { useTreatments } from '@/hooks/pages/_app/treatments';
import { combineSerializedBackendFilters } from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping<TreatmentSortBy> = {
  name: 'name',
  price: 'price',
  color: 'color',
  status: 'isActive'
};

const DEFAULT_TAB_FILTER: TreatmentTabFilter = 'all';

function treatmentsTabToParams(
  tab: TreatmentTabFilter
): Partial<GetTreatmentsQueryParams> {
  if (tab === 'active') return { isActive: true };
  if (tab === 'inactive') return { isActive: false };

  return {};
}

export type TreatmentsPageResultHook = ReturnType<typeof useTreatmentsPage>;

export function useTreatmentsPage() {
  const { t } = useTranslation();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/treatments'
  });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const filterFields = useMemo(() => getTreatmentFilterFields(t), [t]);
  const [search, setSearch] = useState('');
  const tableSort = useTableSort(COLUMN_SORT_MAPPING);

  const urlTab = useUrlTabFilter<TreatmentTabFilter>({
    to: '/treatments',
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tabFilter
  });
  const { onFiltersChange } = useUrlFilterSync({ to: '/treatments' });
  const tableFilters = useServerAdvancedFilters({
    fields: filterFields,
    feature: 'treatments',
    initialFilterParam: filters,
    onFiltersChange
  });
  const queryParams = useMemo<GetTreatmentsQueryParams>(() => {
    const tabParams = treatmentsTabToParams(urlTab.tabFilter);
    const tabFilterSerialized =
      typeof tabParams.filter === 'string' ? tabParams.filter : undefined;
    const { filter: _omitTabFilter, ...tabRest } = tabParams;
    const combinedFilter = combineSerializedBackendFilters([
      tableFilters.serializedFilter,
      tabFilterSerialized
    ]);

    return {
      ...tabRest,
      ...(search ? { search } : {}),
      ...(combinedFilter ? { filter: combinedFilter } : {}),
      ...tableSort.sortParams
    };
  }, [
    urlTab.tabFilter,
    search,
    tableFilters.serializedFilter,
    tableSort.sortParams
  ]);

  const treatmentsQuery = treatmentsHooks.useGetTreatments(queryParams, {
    staleWhileRevalidate: true
  });
  const tableData = useResolvedPaginatedQueryData(
    treatmentsQuery.data,
    treatmentsQuery.isPending,
    true
  );

  const treatments = useTreatments({
    treatmentsData: tableData,
    isLoading: treatmentsQuery.isPending,
    isFetching: treatmentsQuery.isFetching,
    tabFilter,
    onTabFilterChange: urlTab.onTabFilterChange
  });

  useUrlEditIdConsumer({
    to: '/treatments',
    editId,
    items: tableData.data,
    getId: (row) => row.id,
    onConsume: (row) => {
      treatments.treatmentDialog.openEditDialog({
        id: row.id,
        name: row.name,
        price: row.price,
        color: row.color,
        isActive: row.isActive,
        status: row.isActive ? 'active' : 'inactive'
      });
    }
  });

  const highlight = useUrlHighlight({ to: '/treatments', highlightId });

  return {
    treatments,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled,
    tableSort
  };
}
