import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type {
  ExportJobResponse,
  GetExportJobsQueryParams
} from '@/lib/convex/data/reports';
import { hooks as reportsHooks } from '@/lib/convex/data/reports';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useUrlHighlight } from '@/hooks/common/url-highlight';
import {
  DEFAULT_TAB_FILTER,
  type ReportsTabFilter,
  useReportsColumns,
  useReportsTable
} from '@/hooks/pages/_app/reports/reports-table';

interface ReportsPagePropsHook {
  onOpenExportDialog: () => void;
}

type ReportsTableRow = ExportJobResponse;

export type ReportsPageHook = ReturnType<typeof useReportsPage>;

export function useReportsPage(props: ReportsPagePropsHook) {
  const navigate = useNavigate();
  const { tab, filters, highlightId } = useSearch({ from: '/_app/reports' });
  const tabFilter: ReportsTabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const reportsColumns = useReportsColumns();
  const reportFilterFields = useTableFilterFields(reportsColumns);

  const { onFiltersChange: handleFiltersChange } = useUrlFilterSync({
    to: '/reports'
  });

  const tableFilters = useServerAdvancedFilters({
    fields: reportFilterFields,
    feature: 'reports',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const exportsQueryParams = useMemo((): GetExportJobsQueryParams | undefined => {
    const entityType = tabFilter === 'all' ? undefined : tabFilter;
    const searchParam = deferredSearch || undefined;
    const filter = tableFilters.serializedFilter;
    if (!entityType && !searchParam && !filter) {
      return undefined;
    }

    return {
      ...(entityType ? { entityType } : {}),
      ...(searchParam ? { search: searchParam } : {}),
      ...(filter ? { filter } : {})
    };
  }, [deferredSearch, tableFilters.serializedFilter, tabFilter]);

  const exportsQuery = reportsHooks.useGetExportJobs(exportsQueryParams, {
    errorDisplay: 'inline'
  });
  const exportsSourceQuery = reportsHooks.useGetExportJobs(
    { limit: 1 },
    { errorDisplay: 'silent' }
  );

  const handleTabFilterChange = useCallback(
    (value: ReportsTabFilter) => {
      navigate({
        to: '/reports',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate]
  );

  const reportsTable = useReportsTable({
    onOpenExportDialog: props.onOpenExportDialog,
    exportJobs: exportsQuery.data.data,
    isQueryLoading: exportsQuery.isLoading,
    tabFilter,
    onTabFilterChange: handleTabFilterChange,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch
  });

  const highlight = useUrlHighlight({ to: '/reports', highlightId });

  const isSourceEmpty =
    exportsSourceQuery.isFetched && exportsSourceQuery.data.meta.total === 0;
  const isError = exportsQuery.isError;
  const onRetry = useCallback(() => {
    void exportsQuery.refetch();
  }, [exportsQuery.refetch]);

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<ReportsTableRow, unknown, ReportsTabFilter> => ({
      tableId: 'reports',
      columns: reportsTable.columns,
      data: reportsTable.data,
      isLoading: reportsTable.isLoading,
      isFetching: reportsTable.isFetching,
      tabs: reportsTable.tabs,
      action: reportsTable.action,
      rowActions: reportsTable.rowActions,
      labels: reportsTable.labels,
      isSourceEmpty,
      isError,
      onRetry,
      advancedFilters: reportsTable.advancedFilters,
      onSearchChange: reportsTable.onSearchChange,
      tabFilter: reportsTable.tabFilter,
      onTabFilterChange: reportsTable.handleTabFilterChange,
      highlightedRowId: highlight.highlightedRowId,
      onHighlightHandled: highlight.onHighlightHandled,
      searchResetToken: highlight.highlightedRowId,
      getRowId: (row) => row.id,
      manualTabFilter: true
    }),
    [
      highlight.highlightedRowId,
      highlight.onHighlightHandled,
      isError,
      isSourceEmpty,
      onRetry,
      reportsTable.action,
      reportsTable.advancedFilters,
      reportsTable.columns,
      reportsTable.data,
      reportsTable.handleTabFilterChange,
      reportsTable.isFetching,
      reportsTable.isLoading,
      reportsTable.labels,
      reportsTable.onSearchChange,
      reportsTable.rowActions,
      reportsTable.tabFilter,
      reportsTable.tabs
    ]
  );

  return { dataTablePageProps };
}
