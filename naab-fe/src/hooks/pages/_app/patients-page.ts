import { useMemo, useState } from 'react';
import { patientListPageQuery } from '@/lib/convex/data/patients';
import type {
  GetPatientsQueryParams,
  PatientListResponse,
  PatientSortBy
} from '@/lib/convex/data/patients/types';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { pickTablePageChrome } from '@/hooks/common/table-page-chrome';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import {
  PATIENTS_COLUMN_SORT_MAPPING,
  patientsTabToParams
} from '@/hooks/pages/_app/patients-page-params';
import { buildPatientsColumns, usePatients } from '@/hooks/pages/_app/patients';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  type PatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';

export type PatientsPageResultHook = ReturnType<typeof usePatientsPage>;

export function usePatientsPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const columns = useMemo(() => buildPatientsColumns(t), [t]);
  const [referenceTimestamp] = useState(getPatientActivityReferenceTimestampMs);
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
    defaultTab: DEFAULT_PATIENT_ACTIVITY_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: columns as ColumnDef<
      PatientListResponse['data'][number],
      unknown
    >[],
    feature: 'patients',
    columnSortMapping: PATIENTS_COLUMN_SORT_MAPPING,
    query: patientListPageQuery,
    tabToParams: patientsTabToParams,
    extraParams,
    sourceScopeParams: {
      referenceTimestamp
    },
    serverPagination: true
  });

  const patients = usePatients({
    patientsData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns
  });

  return {
    patients,
    ...pickTablePageChrome(tablePage)
  };
}
