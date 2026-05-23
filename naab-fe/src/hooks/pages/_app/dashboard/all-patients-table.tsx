import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  DashboardPatientRow,
  DashboardPatientSortBy
} from '@/lib/convex/data/dashboard';
import type { PatientGender } from '@naab/shared/clinical';
import { useRouter } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useDashboardListPatients } from '@/hooks/pages/_app/dashboard/use-dashboard-list-patients';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  type PatientActivityFilter,
  type PatientActivityQueryFilter
} from '@/utils/common/patient-activity-filter';

const DASHBOARD_PATIENTS_SORT_MAPPING: ColumnSortMapping<DashboardPatientSortBy> =
  {
    name: 'fullName',
    phone: 'phone',
    gender: 'gender'
  };

export interface PatientRow {
  id: string;
  name: string;
  phone: string | null;
  gender: PatientGender | null;
}

export interface AllPatientsTableHook {
  dataTable: DataTableHook<PatientRow>;
  activityFilterOptions: {
    value: PatientActivityQueryFilter;
    label: string;
  }[];
  activityFilter: PatientActivityFilter;
  setActivityFilter: (value: PatientActivityFilter) => void;
  isSourceEmpty?: boolean;
  handleSearchChange: (value: string) => void;
  showLoadingState: boolean;
  handleRowClick: (patientId: string) => void;
}

function mapDashboardPatientRows(rows: DashboardPatientRow[]): PatientRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: row.fullName,
    phone: row.phone,
    gender: row.gender
  }));
}

export function useAllPatientsTable(): AllPatientsTableHook {
  const { t } = useTranslation();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [activityFilter, setActivityFilter] = useState<PatientActivityFilter>(
    DEFAULT_PATIENT_ACTIVITY_FILTER
  );
  const tableSort = useTableSort(DASHBOARD_PATIENTS_SORT_MAPPING);

  const trimmedSearch = searchTerm.trim();
  const filtersAreActive =
    trimmedSearch.length > 0 ||
    activityFilter !== DEFAULT_PATIENT_ACTIVITY_FILTER;
  const queryActivityFilter =
    activityFilter === DEFAULT_PATIENT_ACTIVITY_FILTER
      ? undefined
      : activityFilter;

  const {
    rows: dentistPatientRows,
    totalCount: dentistPatientTotalCount,
    pageIndex: dentistPatientPageIndex,
    pageSize: dentistPatientPageSize,
    isLoading: dentistPatientsLoading,
    goToNextPage: goToNextDentistPatientPage,
    goToPreviousPage: goToPreviousDentistPatientPage
  } = useDashboardListPatients({
    search: searchTerm,
    activityFilter: queryActivityFilter,
    sortBy: tableSort.sortParams.sortBy,
    sortOrder: tableSort.sortParams.sortOrder
  });
  const {
    totalCount: sourcePatientTotalCount,
    isFetched: sourcePatientsFetched
  } = useDashboardListPatients(
    {
      search: '',
      activityFilter: undefined,
      sortBy: undefined,
      sortOrder: undefined
    },
    { enabled: filtersAreActive }
  );

  const queryStateKey = useMemo(
    () =>
      JSON.stringify({
        search: trimmedSearch,
        activityFilter,
        sortBy: tableSort.sortParams.sortBy,
        sortOrder: tableSort.sortParams.sortOrder,
        pageIndex: dentistPatientPageIndex
      }),
    [
      trimmedSearch,
      activityFilter,
      tableSort.sortParams.sortBy,
      tableSort.sortParams.sortOrder,
      dentistPatientPageIndex
    ]
  );

  const queryPatients = useMemo(
    () => mapDashboardPatientRows(dentistPatientRows),
    [dentistPatientRows]
  );

  const settledRef = useRef({ key: queryStateKey, patients: queryPatients });
  if (!dentistPatientsLoading) {
    settledRef.current = { key: queryStateKey, patients: queryPatients };
  }

  const isQueryStateTransitioning =
    dentistPatientsLoading && settledRef.current.key !== queryStateKey;
  const allPatients = isQueryStateTransitioning
    ? settledRef.current.patients
    : queryPatients;
  const showLoadingState =
    dentistPatientsLoading || isQueryStateTransitioning;

  const activityFilterOptions = useMemo(
    () => [
      {
        value: 'recently_visited' as const,
        label: t('dashboard.allCustomers.activity.recentlyVisited')
      },
      {
        value: 'idle' as const,
        label: t('dashboard.allCustomers.activity.idle')
      },
      {
        value: 'no_visits' as const,
        label: t('dashboard.allCustomers.activity.noVisits')
      }
    ],
    [t]
  );

  const columns = useMemo<ColumnDef<PatientRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: t('dashboard.allCustomers.table.headers.name'),
        cell: ({ row }) => (
          <TruncateText className="w-fit max-w-fit text-start">
            {row.original.name}
          </TruncateText>
        ),
        size: 220
      },
      {
        accessorKey: 'phone',
        id: 'phone',
        header: t('dashboard.allCustomers.table.headers.phone'),
        cell: ({ row }) => (
          <TruncateText className="text-start" dir="ltr">
            {row.original.phone?.trim() ? row.original.phone : '-'}
          </TruncateText>
        )
      },
      {
        accessorKey: 'gender',
        id: 'gender',
        header: t('dashboard.allCustomers.table.headers.gender'),
        cell: ({ row }) => {
          const gender = row.original.gender;
          if (!gender) return '-';

          return t(`dashboard.allCustomers.gender.${gender}`);
        }
      }
    ],
    [t]
  );

  const handleServerPageChange = useCallback(
    (nextPage: number) => {
      const targetIndex = nextPage - 1;
      if (targetIndex > dentistPatientPageIndex) {
        goToNextDentistPatientPage();
      } else if (targetIndex < dentistPatientPageIndex) {
        goToPreviousDentistPatientPage();
      }
    },
    [
      dentistPatientPageIndex,
      goToNextDentistPatientPage,
      goToPreviousDentistPatientPage
    ]
  );

  const dataTable = useDataTable({
    columns,
    data: allPatients,
    initialSorting: tableSort.sorting,
    onSortingChange: tableSort.onSortingChange,
    columnSortMapping: DASHBOARD_PATIENTS_SORT_MAPPING,
    serverPagination: {
      page: dentistPatientPageIndex + 1,
      pageSize: dentistPatientPageSize,
      total: dentistPatientTotalCount,
      onPageChange: handleServerPageChange
    }
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
  }, []);

  const handleRowClick = useCallback(
    (patientId: string) => {
      router.navigate({ to: '/patients/$patientId', params: { patientId } });
    },
    [router]
  );

  const isSourceEmpty = filtersAreActive
    ? sourcePatientsFetched
      ? sourcePatientTotalCount === 0
      : false
    : dentistPatientTotalCount === 0;

  return {
    dataTable,
    activityFilterOptions,
    activityFilter,
    setActivityFilter,
    isSourceEmpty,
    handleSearchChange,
    showLoadingState,
    handleRowClick
  };
}
