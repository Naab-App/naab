import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetPatientsQueryParams, PatientSortBy } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useSearch } from '@tanstack/react-router';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { usePatients } from '@/hooks/pages/_app/patients';
import { getPatientFilterFields } from '@/constants/pages/_app/patients/filter-fields';
import { useConvexAppLivePatientsListStore } from '@/stores/convex-app-live-patients-list';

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
  if (tab === 'active') return { isActive: true };
  if (tab === 'inactive') return { isActive: false };

  return {};
}

export type PatientsPageResultHook = ReturnType<typeof usePatientsPage>;

export function usePatientsPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const filterFields = useMemo(() => getPatientFilterFields(t), [t]);

  const tablePage = useTablePageQuery({
    route: { to: '/patients' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    filterFields,
    feature: 'patients',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: convexApi.patients.list,
    tabToParams: patientsTabToParams
  });

  const setPatientsListLiveParams = useConvexAppLivePatientsListStore(
    (s) => s.setPatientsListLiveParams
  );
  useEffect(() => {
    setPatientsListLiveParams(tablePage.queryParams);
  }, [tablePage.queryParams, setPatientsListLiveParams]);

  const patients = usePatients({
    patientsData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange
  });

  return {
    patients,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    tableSort: tablePage.tableSort
  };
}
