import { useMemo } from 'react';
import type {
  GetPatientsQueryParams,
  PatientSortBy
} from '@/lib/convex/data/patients/types';
import { patientListPageQuery } from '@/lib/convex/data/patients';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getPatientFilterFields } from '@/constants/pages/_app/patients/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { usePatients } from '@/hooks/pages/_app/patients';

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

  const tablePage = useTablePageQuery({
    route: { to: '/patients' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    filterFields,
    feature: 'patients',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: patientListPageQuery,
    tabToParams: patientsTabToParams
  });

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
