import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DashboardPatientSortBy } from '@/lib/convex/data/dashboard';
import { useRouter } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY } from '@/constants/pages/_app/dashboard';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useDashboardListPatients } from '@/hooks/pages/_app/dashboard/use-dashboard-list-patients';

const DASHBOARD_PATIENTS_SORT_MAPPING: ColumnSortMapping<DashboardPatientSortBy> =
  {
    name: 'fullName',
    phone: 'phone',
    gender: 'gender'
  };

export type PatientGender = 'male' | 'female' | 'other';

export type FilterStatus = 'all' | 'active' | 'inactive';

export interface PatientRow {
  id: string;
  name: string;
  phone: string | null;
  gender: PatientGender | null;
}

export interface AllPatientsTableHook {
  dataTable: DataTableHook<PatientRow>;
  patients: PatientRow[];
  filterStatusOptions: { value: 'active' | 'inactive'; label: string }[];
  searchTerm: string;
  statusFilter: FilterStatus;
  sorting: SortingState;
  setStatusFilter: (value: FilterStatus) => void;
  filtersAreActive: boolean;
  handleResetFilters: () => void;
  handleSearchChange: (value: string) => void;
  handleSortingChange: (columnId: string) => void;
  resetKey: number;
  isLoading: boolean;
  isPlaceholderData: boolean;
  showLoadingState: boolean;
  handleRowClick: (patientId: string) => void;
}

function shouldSkipAllPatientsLoadingState(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  return (
    window.sessionStorage.getItem(DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY) ===
    '1'
  );
}

function getDashboardPatientsQueryStateKey(params: {
  search: string;
  statusFilter: FilterStatus;
  sortBy: DashboardPatientSortBy | undefined;
  sortOrder: 'asc' | 'desc' | undefined;
  pageIndex: number;
}): string {
  return JSON.stringify(params);
}

export function useAllPatientsTable(): AllPatientsTableHook {
  const { t } = useTranslation();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [skipLoadingState, setSkipLoadingState] = useState(
    shouldSkipAllPatientsLoadingState
  );
  const [settledPatients, setSettledPatients] = useState<PatientRow[]>([]);
  const [settledQueryStateKey, setSettledQueryStateKey] = useState<
    string | null
  >(null);
  const tableSort = useTableSort(DASHBOARD_PATIENTS_SORT_MAPPING);
  const [resetKey, setResetKey] = useState(0);

  const isActiveFilter =
    statusFilter === 'all' ? undefined : statusFilter === 'active';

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
    isActive: isActiveFilter,
    sortBy: tableSort.sortParams.sortBy,
    sortOrder: tableSort.sortParams.sortOrder
  });

  const queryStateKey = useMemo(
    () =>
      getDashboardPatientsQueryStateKey({
        search: searchTerm.trim(),
        statusFilter,
        sortBy: tableSort.sortParams.sortBy,
        sortOrder: tableSort.sortParams.sortOrder,
        pageIndex: dentistPatientPageIndex
      }),
    [
      searchTerm,
      statusFilter,
      tableSort.sortParams.sortBy,
      tableSort.sortParams.sortOrder,
      dentistPatientPageIndex
    ]
  );

  const queryPatients = useMemo<PatientRow[]>(() => {
    return dentistPatientRows.map((row) => ({
      id: row.id,
      name: row.fullName,
      phone: row.phone,
      gender: (row.gender as PatientGender | null) ?? null
    }));
  }, [dentistPatientRows]);

  useEffect(() => {
    if (dentistPatientsLoading) {
      return;
    }

    setSettledPatients(queryPatients);
    setSettledQueryStateKey(queryStateKey);
  }, [dentistPatientsLoading, queryPatients, queryStateKey]);

  const isQueryStateTransitioning =
    settledQueryStateKey !== null &&
    settledQueryStateKey !== queryStateKey &&
    dentistPatientsLoading;

  useEffect(() => {
    if (!skipLoadingState) {
      return;
    }

    if (dentistPatientsLoading || isQueryStateTransitioning) {
      return;
    }

    window.sessionStorage.removeItem(DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY);
    setSkipLoadingState(false);
  }, [dentistPatientsLoading, isQueryStateTransitioning, skipLoadingState]);

  const showLoadingState =
    !skipLoadingState && (dentistPatientsLoading || isQueryStateTransitioning);

  const allPatients = useMemo(
    () => (isQueryStateTransitioning ? settledPatients : queryPatients),
    [isQueryStateTransitioning, queryPatients, settledPatients]
  );

  const filterStatusOptions = useMemo(
    () => [
      {
        value: 'active' as const,
        label: t('dashboard.allCustomers.status.active')
      },
      {
        value: 'inactive' as const,
        label: t('dashboard.allCustomers.status.inactive')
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
          <TruncateText className="max-w-[120px] xl:max-w-none">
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
          <span dir="ltr">
            {row.original.phone?.trim() ? row.original.phone : '-'}
          </span>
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

  const handleSortingChange = useCallback(
    (columnId: string) => {
      tableSort.onSortingChange(
        ((previousSorting: SortingState) => {
          const currentSort = previousSorting.find(
            (item) => item.id === columnId
          );
          if (!currentSort) {
            return [{ id: columnId, desc: true }];
          }
          if (currentSort.desc) {
            return [{ id: columnId, desc: false }];
          }

          return [];
        })(tableSort.sorting)
      );
    },
    [tableSort]
  );

  const handleResetFilters = useCallback(() => {
    setSearchTerm('');
    setStatusFilter('all');
    dataTable.setSearchQuery('');
    setResetKey((k) => k + 1);
  }, [dataTable]);

  const handleRowClick = useCallback(
    (patientId: string) => {
      router.navigate({ to: '/patients/$patientId', params: { patientId } });
    },
    [router]
  );

  const normalizedSearchTerm = searchTerm.trim();
  const filtersAreActive =
    normalizedSearchTerm.length > 0 || statusFilter !== 'all';

  return {
    dataTable,
    patients: allPatients,
    filterStatusOptions,
    searchTerm,
    statusFilter,
    sorting: tableSort.sorting,
    setStatusFilter,
    filtersAreActive,
    handleResetFilters,
    handleSearchChange,
    handleSortingChange,
    resetKey,
    isLoading: dentistPatientsLoading,
    isPlaceholderData: isQueryStateTransitioning,
    showLoadingState,
    handleRowClick
  };
}
