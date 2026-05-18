import { useMemo } from 'react';
import type {
  GetTreatmentsQueryParams,
  TreatmentSortBy
} from '@/lib/convex/data/treatments';
import { treatmentListPageQuery } from '@/lib/convex/data/treatments';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getTreatmentFilterFields } from '@/constants/pages/_app/treatments/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import { useTreatments } from '@/hooks/pages/_app/treatments';

const COLUMN_SORT_MAPPING: ColumnSortMapping<TreatmentSortBy> = {
  name: 'name',
  price: { field: 'price', type: 'number' },
  color: 'color',
  status: { field: 'isActive', type: 'boolean' }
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
  const filterFields = useMemo(() => getTreatmentFilterFields(t), [t]);

  const tablePage = useTablePageQuery({
    route: { to: '/treatments' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    filterFields,
    feature: 'treatments',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: treatmentListPageQuery,
    tabToParams: treatmentsTabToParams,
    sourceQueryParams: { limit: 1 }
  });

  const treatments = useTreatments({
    treatmentsData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange
  });

  useUrlEditIdConsumer({
    to: '/treatments',
    editId,
    items: tablePage.data.data,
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
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
