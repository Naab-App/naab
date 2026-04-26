import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import type {
  ExportEntityType,
  GetExportJobsQueryParams
} from '@/lib/convex/data/reports';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getReportFilterFields } from '@/constants/pages/_app/reports/filter-fields';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import {
  DEFAULT_TAB_FILTER,
  type ReportsTabFilter,
  useReportsTable
} from '@/hooks/pages/_app/reports/reports-table';
import { hooks as reportsHooks } from '@/lib/convex/data/reports';

interface ReportsPagePropsHook {
  onOpenExportDialog: () => void;
}

export type ReportsPageResultHook = ReturnType<typeof useReportsPage>;

export function useReportsPage(props: ReportsPagePropsHook) {
  const navigate = useNavigate();
  const { tab, filters, highlightId } = useSearch({ from: '/_app/reports' });
  const tabFilter: ReportsTabFilter = tab ?? DEFAULT_TAB_FILTER;
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const reportFilterFields = useMemo(() => getReportFilterFields(t), [t]);
  const currentUser = authHooks.useGetCurrentUser().data;
  const currentUserId = currentUser?._id ?? null;

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/reports',
        to: '/reports',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const tableFilters = useServerAdvancedFilters({
    fields: reportFilterFields,
    feature: 'reports',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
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

  const exportsQuery = reportsHooks.useGetExportJobs(exportsQueryParams);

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
    currentUserId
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
    highlightedRowId: highlightId,
    onHighlightHandled: handleHighlightHandled
  };
}
