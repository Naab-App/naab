import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type {
  ExportEntityType,
  GetExportJobsQueryParams
} from '@/lib/convex/data/reports';
import { hooks as reportsHooks } from '@/lib/convex/data/reports';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import { useTableFilterFields } from '@/hooks/common/table-filter-fields';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useReportsColumns } from '@/hooks/pages/_app/reports/reports-columns';
import {
  DEFAULT_TAB_FILTER,
  type ReportsTabFilter,
  useReportsTable
} from '@/hooks/pages/_app/reports/reports-table';

interface ReportsPagePropsHook {
  onOpenExportDialog: () => void;
}

export function useReportsPage(props: ReportsPagePropsHook) {
  const navigate = useNavigate();
  const { tab, filters, highlightId } = useSearch({ from: '/_app/reports' });
  const tabFilter: ReportsTabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const reportsColumns = useReportsColumns();
  const reportFilterFields = useTableFilterFields(reportsColumns);

  const onFiltersChange = useUrlFilterSync('/reports');

  const tableFilters = useServerAdvancedFilters({
    fields: reportFilterFields,
    feature: 'reports',
    initialFilterParam: filters,
    onFiltersChange
  });

  const exportsQueryParams = useMemo(() => {
    const params: GetExportJobsQueryParams = {};
    if (tabFilter !== 'all') {
      params.entityType = tabFilter as ExportEntityType;
    }
    if (deferredSearch) {
      params.search = deferredSearch;
    }
    if (tableFilters.serializedFilter) {
      params.filter = tableFilters.serializedFilter;
    }

    return Object.keys(params).length > 0 ? params : undefined;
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
    exportJobs: exportsQuery.data?.data ?? [],
    isQueryLoading: exportsQuery.isLoading,
    tabFilter,
    onTabFilterChange: handleTabFilterChange,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    columns: reportsColumns
  });

  const handleHighlightHandled = useCallback(() => {
    navigate({
      to: '/reports',
      search: { tab, filters, highlightId: undefined },
      replace: true
    });
  }, [filters, navigate, tab]);

  return {
    reportsTable,
    isSourceEmpty:
      exportsSourceQuery.isFetched && exportsSourceQuery.data.meta.total === 0,
    isError: exportsQuery.isError,
    onRetry: () => {
      void exportsQuery.refetch();
    },
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled
  };
}
