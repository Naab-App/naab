import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DashboardPatientRow } from '@/lib/convex/data/dashboard';
import type { DashboardPatientSortBy } from '@/lib/convex/data/dashboard';
import { UsersIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { DataTableCoreLabels } from '@/@types/common/components/data-table/data-table-core';
import { DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY } from '@/constants/pages/_app/dashboard';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import { useDirection } from '@/hooks/common/direction';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useStaleQuerySnapshot } from '@/hooks/common/stale-query-snapshot';
import {
  buildAllPatientsTableColumns,
  type PatientRow
} from '@/hooks/pages/_app/dashboard/all-patients-table-columns';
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

export type { PatientGender } from '@naab/shared/clinical';
export type { PatientRow } from '@/hooks/pages/_app/dashboard/all-patients-table-columns';

export interface AllPatientsTableFooterView {
  showingEntriesLabel: string;
  previousLabel: string;
  nextLabel: string;
  isPreviousDisabled: boolean;
  isNextDisabled: boolean;
  isRtl: boolean;
}

export interface AllPatientsTableHook {
  dataTable: DataTableHook<PatientRow>;
  tableFooter: AllPatientsTableFooterView;
  activityFilterOptions: {
    value: PatientActivityQueryFilter;
    label: string;
  }[];
  activityFilter: PatientActivityFilter;
  setActivityFilter: (value: PatientActivityFilter) => void;
  isSourceEmpty?: boolean;
  handleSearchChange: (value: string) => void;
  showLoadingState: boolean;
  handleRowClick: (row: PatientRow) => void;
  searchPlaceholder: string;
  tableLabels: DataTableCoreLabels;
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

function mapDashboardPatientRowToPatientRow(
  row: DashboardPatientRow
): PatientRow {
  return {
    id: row.id,
    name: row.fullName,
    phone: row.phone,
    gender: row.gender
  };
}

function getDashboardPatientsQueryStateKey(params: {
  search: string;
  activityFilter: PatientActivityFilter;
  sortBy: DashboardPatientSortBy | undefined;
  sortOrder: 'asc' | 'desc' | undefined;
  pageIndex: number;
}): string {
  return JSON.stringify(params);
}

export function useAllPatientsTable(): AllPatientsTableHook {
  const { t } = useTranslation();
  const { isRtl } = useDirection();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [activityFilter, setActivityFilter] = useState<PatientActivityFilter>(
    DEFAULT_PATIENT_ACTIVITY_FILTER
  );
  const [skipLoadingState, setSkipLoadingState] = useState(
    shouldSkipAllPatientsLoadingState
  );
  const tableSort = useTableSort(DASHBOARD_PATIENTS_SORT_MAPPING);

  const normalizedSearchTerm = searchTerm.trim();
  const queryActivityFilter =
    activityFilter === DEFAULT_PATIENT_ACTIVITY_FILTER
      ? undefined
      : activityFilter;
  const filtersAreActive =
    normalizedSearchTerm.length > 0 ||
    activityFilter !== DEFAULT_PATIENT_ACTIVITY_FILTER;

  const {
    rows: dentistPatientRows,
    totalCount: dentistPatientTotalCount,
    pageIndex: dentistPatientPageIndex,
    pageSize: dentistPatientPageSize,
    isLoading: dentistPatientsLoading,
    goToNextPage: goToNextDentistPatientPage,
    goToPreviousPage: goToPreviousDentistPatientPage
  } = useDashboardListPatients({
    search: normalizedSearchTerm,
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
      getDashboardPatientsQueryStateKey({
        search: normalizedSearchTerm,
        activityFilter,
        sortBy: tableSort.sortParams.sortBy,
        sortOrder: tableSort.sortParams.sortOrder,
        pageIndex: dentistPatientPageIndex
      }),
    [
      normalizedSearchTerm,
      activityFilter,
      tableSort.sortParams.sortBy,
      tableSort.sortParams.sortOrder,
      dentistPatientPageIndex
    ]
  );

  const queryPatients = useMemo(
    () => dentistPatientRows.map(mapDashboardPatientRowToPatientRow),
    [dentistPatientRows]
  );

  const { displayData: allPatients, isTransitioning: isQueryStateTransitioning } =
    useStaleQuerySnapshot({
      data: queryPatients,
      queryStateKey,
      isLoading: dentistPatientsLoading
    });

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

  const columns = useMemo(() => buildAllPatientsTableColumns(t), [t]);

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
    (row: PatientRow) => {
      router.navigate({
        to: '/patients/$patientId',
        params: { patientId: row.id }
      });
    },
    [router]
  );

  const searchPlaceholder = t('common.dataTable.searchPlaceholders.patients');

  const tableLabels = useMemo<DataTableCoreLabels>(
    () => ({
      emptyTitle: t('dashboard.allCustomers.table.emptyMessage'),
      emptyDescription: t('dashboard.allCustomers.table.emptyDescription'),
      criteriaEmptyTitle: t('common.dataTable.criteriaEmptyTitle'),
      criteriaEmptyDescription: t('common.dataTable.criteriaEmptyDescription'),
      emptyIcon: UsersIcon
    }),
    [t]
  );

  const isSourceEmpty = filtersAreActive
    ? sourcePatientsFetched
      ? sourcePatientTotalCount === 0
      : false
    : dentistPatientTotalCount === 0;

  const tableFooter = useMemo<AllPatientsTableFooterView>(
    () => ({
      showingEntriesLabel:
        dataTable.totalRows > 0
          ? t('common.dataTable.showingEntries', {
              start: dataTable.startEntry,
              end: dataTable.endEntry,
              total: dataTable.totalRows
            })
          : '',
      previousLabel: t('dashboard.allCustomers.pagination.previous'),
      nextLabel: t('dashboard.allCustomers.pagination.next'),
      isPreviousDisabled:
        dataTable.totalRows === 0 || !dataTable.canGoPrevious,
      isNextDisabled: dataTable.totalRows === 0 || !dataTable.canGoNext,
      isRtl
    }),
    [
      dataTable.canGoNext,
      dataTable.canGoPrevious,
      dataTable.endEntry,
      dataTable.startEntry,
      dataTable.totalRows,
      isRtl,
      t
    ]
  );

  return {
    dataTable,
    tableFooter,
    activityFilterOptions,
    activityFilter,
    setActivityFilter,
    isSourceEmpty,
    handleSearchChange,
    showLoadingState,
    handleRowClick,
    searchPlaceholder,
    tableLabels
  };
}
