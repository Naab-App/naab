import { useMemo } from 'react';
import type {
  GetTreatmentsQueryParams,
  TreatmentListResponse,
  TreatmentSortBy
} from '@/lib/convex/data/treatments';
import { treatmentListPageQuery } from '@/lib/convex/data/treatments';
import type { TreatmentTabFilter } from '@/schemas/routes/_app/treatments';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { useUrlEditIdConsumer } from '@/hooks/common/url-edit-id-consumer';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  buildTreatmentsColumns,
  useTreatments
} from '@/hooks/pages/_app/treatments';

const COLUMN_SORT_MAPPING: ColumnSortMapping<TreatmentSortBy> = {
  name: 'name',
  price: { field: 'price', type: 'number' },
  color: 'color',
  scope: 'scope',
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

export function useTreatmentsPage() {
  const { t } = useTranslation();
  const { tab, filters, editId, highlightId } = useSearch({
    from: '/_app/treatments'
  });
  const columns = useMemo(() => buildTreatmentsColumns(t), [t]);

  const filterColumns = columns as ColumnDef<
    TreatmentListResponse['data'][number],
    unknown
  >[];

  const tablePage = useTablePageQuery({
    route: { to: '/treatments' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'treatments',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: treatmentListPageQuery,
    tabToParams: treatmentsTabToParams,
    sourceScopeParams: {},
    serverPagination: true
  });

  const treatments = useTreatments({
    treatmentsData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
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
        scope: row.scope,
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
    isError: tablePage.isError,
    onRetry: tablePage.refetch,
    highlightedRowId: highlight.highlightedRowId,
    onHighlightHandled: highlight.onHighlightHandled,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
