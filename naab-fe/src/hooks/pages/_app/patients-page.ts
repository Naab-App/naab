import { useMemo, useState } from 'react';
import { patientListPageQuery } from '@/lib/convex/data/patients';
import type {
  GetPatientsQueryParams,
  PatientListResponse,
  PatientSortBy
} from '@/lib/convex/data/patients/types';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getPatientFilterFields } from '@/constants/pages/_app/patients/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { usePatients } from '@/hooks/pages/_app/patients';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  type PatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';

const COLUMN_SORT_MAPPING: ColumnSortMapping<PatientSortBy> = {
  name: 'fullName',
  family: 'familyName',
  phone: 'phone',
  totalAmount: { field: 'totalInvoiced', type: 'number' },
  totalPaid: { field: 'totalPaid', type: 'number' },
  totalUnpaid: { field: 'totalUnpaid', type: 'number' }
};

function patientsTabToParams(
  tab: PatientActivityFilter
): Partial<GetPatientsQueryParams> {
  if (tab !== DEFAULT_PATIENT_ACTIVITY_FILTER) {
    return { includeInactive: true, activityFilter: tab };
  }

  return { includeInactive: true };
}

export type PatientsPageResultHook = ReturnType<typeof usePatientsPage>;

export function usePatientsPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const filterFields = useMemo(() => getPatientFilterFields(t), [t]);
  const [referenceTimestamp] = useState(getPatientActivityReferenceTimestampMs);
  const defaultTab: PatientActivityFilter = DEFAULT_PATIENT_ACTIVITY_FILTER;
  const extraParams = useMemo<Partial<GetPatientsQueryParams>>(
    () => ({ referenceTimestamp }),
    [referenceTimestamp]
  );

  const tablePage = useTablePageQuery<
    GetPatientsQueryParams,
    PatientListResponse['data'][number],
    PatientActivityFilter,
    PatientSortBy
  >({
    route: { to: '/patients' },
    defaultTab,
    currentTab: tab,
    currentFilters: filters,
    filterFields,
    feature: 'patients',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: patientListPageQuery,
    tabToParams: patientsTabToParams,
    extraParams,
    sourceQueryParams: {
      includeInactive: true,
      referenceTimestamp,
      limit: 1
    }
  });

  const patients = usePatients({
    patientsData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    advancedFilters: tablePage.advancedFilters
  });

  return {
    patients,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination
  };
}
