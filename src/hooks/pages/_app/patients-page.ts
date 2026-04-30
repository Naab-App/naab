import { useMemo, useState } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import type {
  GetPatientsQueryParams,
  PatientSortBy
} from '@/lib/convex/data/patients/types';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getPatientFilterFields } from '@/constants/pages/_app/patients/filter-fields';
import { useResolvedPaginatedQueryData } from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useUrlTabFilter } from '@/hooks/common/url-tab-filter';
import { usePatients } from '@/hooks/pages/_app/patients';
import { combineSerializedBackendFilters } from '@/utils/common/filter-serializer';

const COLUMN_SORT_MAPPING: ColumnSortMapping<PatientSortBy> = {
  name: 'fullName',
  family: 'familyName',
  phone: 'phone',
  totalAmount: 'totalInvoiced',
  totalPaid: 'totalPaid',
  totalUnpaid: 'totalUnpaid'
};

type PatientTabFilter = 'all' | 'active' | 'inactive';

const DEFAULT_TAB_FILTER: PatientTabFilter = 'all';

function patientsTabToParams(
  tab: PatientTabFilter
): Partial<GetPatientsQueryParams> {
  if (tab === 'active') return { includeInactive: true, isActive: true };
  if (tab === 'inactive') return { includeInactive: true, isActive: false };

  return { includeInactive: true };
}

export type PatientsPageResultHook = ReturnType<typeof usePatientsPage>;

export function usePatientsPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const filterFields = useMemo(() => getPatientFilterFields(t), [t]);
  const [search, setSearch] = useState('');
  const tableSort = useTableSort(COLUMN_SORT_MAPPING);
  const urlTab = useUrlTabFilter<PatientTabFilter>({
    to: '/patients',
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab
  });
  const { onFiltersChange } = useUrlFilterSync({ to: '/patients' });
  const tableFilters = useServerAdvancedFilters({
    fields: filterFields,
    feature: 'patients',
    initialFilterParam: filters,
    onFiltersChange
  });

  const queryParams = useMemo(() => {
    const tabParams = patientsTabToParams(urlTab.tabFilter);
    const tabParamsRecord = tabParams as Record<string, unknown>;
    const tabFilterSerialized =
      typeof tabParamsRecord.filter === 'string'
        ? tabParamsRecord.filter
        : undefined;
    const { filter: _omitTabFilter, ...tabRest } = tabParamsRecord;

    const merged: Record<string, unknown> = {
      ...tabRest
    };
    if (search) {
      merged.search = search;
    }
    const combinedFilter = combineSerializedBackendFilters([
      tableFilters.serializedFilter,
      tabFilterSerialized
    ]);
    if (combinedFilter) {
      merged.filter = combinedFilter;
    }
    if (tableSort.sortParams.sortBy) {
      merged.sortBy = tableSort.sortParams.sortBy;
      merged.sortOrder = tableSort.sortParams.sortOrder;
    }

    return merged as GetPatientsQueryParams;
  }, [
    search,
    tableFilters.serializedFilter,
    tableSort.sortParams,
    urlTab.tabFilter
  ]);

  const patientsListQuery = patientsHooks.useGetPatients(queryParams);
  const patientsData = useResolvedPaginatedQueryData(
    patientsListQuery.data,
    patientsListQuery.isLoading,
    true
  );

  const patients = usePatients({
    patientsData,
    isLoading: patientsListQuery.isLoading,
    isFetching: patientsListQuery.isFetching,
    tabFilter: urlTab.tabFilter,
    onTabFilterChange: urlTab.onTabFilterChange
  });

  return {
    patients,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    tableSort
  };
}
