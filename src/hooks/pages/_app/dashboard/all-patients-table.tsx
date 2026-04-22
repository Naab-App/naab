import { useCallback, useEffect, useMemo, useState } from 'react';
import type { PatientSortBy } from '@/lib/domain-types/patients';
import { api } from '@/lib/app-data';
import { CheckCircleIcon, MinusCircleIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY } from '@/constants/pages/_app/dashboard';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useServerSort } from '@/hooks/common/sorting';

const DASHBOARD_PATIENTS_SORT_MAPPING: ColumnSortMapping<PatientSortBy> = {
  name: 'fullName',
  phone: 'phone',
  gender: 'gender',
  status: 'status'
};

export type PatientGender = 'male' | 'female' | 'other';

export type PatientStatus = 'active' | 'inactive';

export type FilterStatus = PatientStatus | 'all';

export interface PatientRow {
  id: string;
  name: string;
  phone: string;
  gender: PatientGender | null;
  isActive: boolean;
  status: PatientStatus;
}

type BadgeVariant = 'success' | 'secondary';

const PATIENT_STATUS_META: Record<
  PatientStatus,
  { labelKey: string; variant: BadgeVariant }
> = {
  active: {
    labelKey: 'dashboard.allCustomers.status.active',
    variant: 'success'
  },
  inactive: {
    labelKey: 'dashboard.allCustomers.status.inactive',
    variant: 'secondary'
  }
};

export interface AllPatientsTableHook {
  dataTable: DataTableHook<PatientRow>;
  patients: PatientRow[];
  statusMeta: Record<PatientStatus, { label: string; variant: BadgeVariant }>;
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
  sortBy: PatientSortBy | undefined;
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
  const serverSort = useServerSort(DASHBOARD_PATIENTS_SORT_MAPPING);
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
  } = api.dashboard.hooks.useDashboardListPatients({
    search: searchTerm,
    isActive: isActiveFilter,
    sortBy: serverSort.sortParams.sortBy,
    sortOrder: serverSort.sortParams.sortOrder
  });

  const queryStateKey = useMemo(
    () =>
      getDashboardPatientsQueryStateKey({
        search: searchTerm.trim(),
        statusFilter,
        sortBy: serverSort.sortParams.sortBy,
        sortOrder: serverSort.sortParams.sortOrder,
        pageIndex: dentistPatientPageIndex
      }),
    [
      searchTerm,
      statusFilter,
      serverSort.sortParams.sortBy,
      serverSort.sortParams.sortOrder,
      dentistPatientPageIndex
    ]
  );

  const queryPatients = useMemo<PatientRow[]>(() => {
    return dentistPatientRows.map((row) => ({
      id: row.id,
      name: row.fullName,
      phone: row.phone ?? '',
      gender: (row.gender as PatientGender | null) ?? null,
      isActive: row.isActive,
      status: row.status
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
    !skipLoadingState &&
    (dentistPatientsLoading || isQueryStateTransitioning);

  const allPatients = useMemo(
    () => (isQueryStateTransitioning ? settledPatients : queryPatients),
    [isQueryStateTransitioning, queryPatients, settledPatients]
  );

  const statusMeta = useMemo(() => {
    return (Object.keys(PATIENT_STATUS_META) as PatientStatus[]).reduce(
      (acc, key) => {
        const meta = PATIENT_STATUS_META[key];
        acc[key] = { label: t(meta.labelKey), variant: meta.variant };

        return acc;
      },
      {} as Record<PatientStatus, { label: string; variant: BadgeVariant }>
    );
  }, [t]);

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
        cell: ({ row }) => <span dir="ltr">{row.original.phone || '-'}</span>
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
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: t('dashboard.allCustomers.table.headers.status'),
        cell: ({ row }) => {
          const status = row.original.status;
          const meta = statusMeta[status];

          return (
            <Badge
              variant={meta.variant}
              icon={
                status === 'active' ? (
                  <CheckCircleIcon weight="bold" />
                ) : (
                  <MinusCircleIcon weight="bold" />
                )
              }
              className="uppercase tracking-wide text-xs px-2 py-0.5"
            >
              <span className="hidden sm:inline">{meta.label}</span>
            </Badge>
          );
        }
      }
    ],
    [t, statusMeta]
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
    initialSorting: serverSort.sorting,
    onSortingChange: serverSort.onSortingChange,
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
      serverSort.onSortingChange(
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
        })(serverSort.sorting)
      );
    },
    [serverSort]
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
    statusMeta,
    searchTerm,
    statusFilter,
    sorting: serverSort.sorting,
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
