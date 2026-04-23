import { useCallback, useMemo, useState } from 'react';
import type { GetPatientsQueryParams, PatientSortBy } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';
import { usePatients } from '@/hooks/pages/_app/patients';
import { usePatientFilterFields } from '@/hooks/pages/_app/patients/filter-fields';

const COLUMN_SORT_MAPPING: ColumnSortMapping<PatientSortBy> = {
  name: 'fullName',
  family: 'familyName',
  phone: 'phone',
  status: 'status',
  totalAmount: 'totalInvoiced',
  totalPaid: 'totalPaid',
  totalUnpaid: 'totalUnpaid'
};

const DEFAULT_TAB_FILTER = 'all';

function buildPatientsQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetPatientsQueryParams {
  const params: GetPatientsQueryParams = {};
  if (tab === 'active') params.isActive = true;
  if (tab === 'inactive') params.isActive = false;
  if (search) params.search = search;
  if (filter) params.filter = filter;

  return params;
}

export type UsePatientsPageReturn = ReturnType<typeof usePatientsPage>;

export function usePatientsPage() {
  const navigate = useNavigate();
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState<string>('');
  const patientFilterFields = usePatientFilterFields();
  const serverSort = useServerSort(COLUMN_SORT_MAPPING);

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/patients',
        to: '/patients',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: patientFilterFields,
    feature: 'patients',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const queryParams = useMemo(() => {
    const params = buildPatientsQueryParams(
      tabFilter,
      search || undefined,
      serverFilters.serializedFilter
    );
    if (serverSort.sortParams.sortBy) {
      params.sortBy = serverSort.sortParams.sortBy;
      params.sortOrder = serverSort.sortParams.sortOrder;
    }

    return params;
  }, [
    tabFilter,
    search,
    serverFilters.serializedFilter,
    serverSort.sortParams
  ]);

  const patientsData = useQuery(
    convexApi.patients.list,
    convexAuthedQuerySkip ? 'skip' : queryParams
  );
  const isPatientsLoading =
    !convexAuthedQuerySkip && patientsData === undefined;

  const resolvedPatientsData = useResolvedPaginatedQueryData(
    patientsData,
    isPatientsLoading,
    !convexAuthedQuerySkip
  );

  const handleTabFilterChange = useCallback(
    (value: 'all' | 'active' | 'inactive') => {
      navigate({
        to: '/patients',
        search: (prev) => ({
          ...prev,
          tab: value === DEFAULT_TAB_FILTER ? undefined : value
        })
      });
    },
    [navigate]
  );

  const patients = usePatients({
    patientsData: resolvedPatientsData,
    isLoading: isPatientsLoading,
    isFetching: isPatientsLoading,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  const prefetchTabData = useCallback(async (value: string) => {
    void value;
  }, []);

  return {
    patients,
    onTabPrefetch: prefetchTabData,
    advancedFilters: serverFilters.advancedFilters,
    onSearchChange: setSearch,
    serverSort
  };
}
