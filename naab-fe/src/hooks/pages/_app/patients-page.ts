import { useMemo, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { PERMISSIONS } from '@/constants/core/permissions';
import { patientListPageQuery } from '@/lib/convex/data/patients';
import type {
  GetPatientsQueryParams,
  PatientListResponse,
  PatientSortBy
} from '@/lib/convex/data/patients/types';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import {
  buildPatientsColumns,
  type PatientRow,
  usePatients
} from '@/hooks/pages/_app/patients';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  type PatientActivityFilter,
  getPatientActivityReferenceTimestampMs
} from '@/utils/common/patient-activity-filter';

const DEFAULT_TAB_FILTER: PatientActivityFilter = DEFAULT_PATIENT_ACTIVITY_FILTER;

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
  if (tab !== DEFAULT_TAB_FILTER) {
    return { activityFilter: tab };
  }

  return {};
}

export type PatientsPageHook = ReturnType<typeof usePatientsPage>;

export function usePatientsPage() {
  const { t } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_app/patients' });
  const columns = useMemo(() => buildPatientsColumns(t), [t]);
  const [referenceTimestamp] = useState(
    getPatientActivityReferenceTimestampMs
  );
  const patientListScopeParams = useMemo<Partial<GetPatientsQueryParams>>(
    () => ({ referenceTimestamp }),
    [referenceTimestamp]
  );

  const filterColumns = columns as ColumnDef<
    PatientListResponse['data'][number],
    unknown
  >[];

  const tablePage = useTablePageQuery<
    GetPatientsQueryParams,
    PatientListResponse['data'][number],
    PatientActivityFilter,
    PatientSortBy
  >({
    route: { to: '/patients' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: filterColumns,
    feature: 'patients',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: patientListPageQuery,
    tabToParams: patientsTabToParams,
    extraParams: patientListScopeParams,
    sourceScopeParams: patientListScopeParams,
    serverPagination: true
  });

  const patients = usePatients({
    patientsData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    columns,
    referenceTimestamp
  });

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<PatientRow, unknown, PatientActivityFilter> => ({
      tableId: 'patients',
      columns: patients.columns,
      data: patients.data,
      isLoading: patients.isLoading,
      isFetching: patients.isFetching,
      tabs: patients.tabs,
      action: patients.action,
      actionPermission: { permission: PERMISSIONS.PATIENTS_CREATE },
      rowActions: patients.rowActions,
      labels: patients.labels,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      onRowClick: patients.handleRowClick,
      onRowHover: patients.handleRowHover,
      tabFilter: patients.tabFilter,
      onTabFilterChange: patients.handleTabFilterChange,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination,
      manualTabFilter: true
    }),
    [
      patients.action,
      patients.columns,
      patients.data,
      patients.handleRowClick,
      patients.handleRowHover,
      patients.handleTabFilterChange,
      patients.isFetching,
      patients.isLoading,
      patients.labels,
      patients.rowActions,
      patients.tabFilter,
      patients.tabs,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.onSearchChange,
      tablePage.refetch,
      tablePage.serverPagination,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange
    ]
  );

  return {
    patients,
    dataTablePageProps
  };
}
