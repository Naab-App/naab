import { useCallback, useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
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
  type TreatmentRow,
  useTreatments
} from '@/hooks/pages/_app/treatments';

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
        isActive: row.isActive,
        status: row.isActive ? 'active' : 'inactive'
      });
    }
  });

  const highlight = useUrlHighlight({ to: '/treatments', highlightId });

  const isTreatmentRowClickable = useCallback(
    () => treatments.canUpdateTreatments,
    [treatments.canUpdateTreatments]
  );

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<TreatmentRow, unknown, TreatmentTabFilter> => ({
      tableId: 'treatments',
      columns: treatments.columns,
      data: treatments.data,
      isLoading: treatments.isLoading,
      isFetching: treatments.isFetching,
      tabs: treatments.tabs,
      action: treatments.action,
      actionPermission: { permission: PERMISSIONS.TREATMENTS_CREATE },
      rowActions: treatments.rowActions,
      labels: treatments.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      tabFilter: treatments.tabFilter,
      onTabFilterChange: treatments.handleTabFilterChange,
      onRowClick: treatments.handleRowClick,
      isRowClickable: isTreatmentRowClickable,
      highlightedRowId: highlight.highlightedRowId,
      onHighlightHandled: highlight.onHighlightHandled,
      searchResetToken: highlight.highlightedRowId,
      getRowId: (row) => row.id,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination,
      manualTabFilter: true,
      minVisibleRows: 2,
      rowHeight: 45
    }),
    [
      highlight.highlightedRowId,
      highlight.onHighlightHandled,
      isTreatmentRowClickable,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.onSearchChange,
      tablePage.refetch,
      tablePage.serverPagination,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange,
      treatments.action,
      treatments.columns,
      treatments.data,
      treatments.handleRowClick,
      treatments.handleTabFilterChange,
      treatments.isFetching,
      treatments.isLoading,
      treatments.labels,
      treatments.rowActions,
      treatments.tabFilter,
      treatments.tabs
    ]
  );

  return {
    treatments,
    dataTablePageProps
  };
}

export type TreatmentsPageHook = ReturnType<typeof useTreatmentsPage>;
