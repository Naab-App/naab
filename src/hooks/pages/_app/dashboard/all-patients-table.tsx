import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import { CheckCircleIcon, MinusCircleIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import type { ColumnDef, SortingState, Updater } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Badge } from '@/components/ui/badge';
import { type DataTableHook, useDataTable } from '@/hooks/common/data-table';
import { getSortingParams } from '@/hooks/common/sorting';

const ROWS_PER_PAGE = 10;
const allPatientsSortFieldMap = {
  name: 'firstName',
  phone: 'phone',
  status: 'status'
} as const;

type AllPatientsSortField = 'firstName' | 'phone' | 'status';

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
  isPlaceholderData: boolean;
  handleRowClick: (patientId: string) => void;
}

export function useAllPatientsTable(): AllPatientsTableHook {
  const { t } = useTranslation();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [resetKey, setResetKey] = useState(0);

  const normalizedSearchTerm = searchTerm.trim();
  const sortingParams = getSortingParams<AllPatientsSortField>(
    sorting,
    allPatientsSortFieldMap
  );
  const statusQueryParam =
    statusFilter === 'active'
      ? { isActive: true as const }
      : statusFilter === 'inactive'
        ? { isActive: false as const }
        : {};
  const patientsQuery = api.patients.hooks.useGetPatients(
    {
      page,
      limit: ROWS_PER_PAGE,
      ...(normalizedSearchTerm ? { search: normalizedSearchTerm } : {}),
      ...statusQueryParam,
      ...(sortingParams.sortBy
        ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
        : {})
    },
    {
      placeholderData: (previousData) => previousData
    }
  );

  const patients = useMemo<PatientRow[]>(() => {
    if (!patientsQuery.data?.data) return [];

    return patientsQuery.data.data.map((patient) => {
      const isActive = patient.isActive ?? true;

      return {
        id: patient.id,
        name: `${patient.firstName} ${patient.lastName}`.trim(),
        phone: patient.phone ?? '',
        gender: (patient.gender as PatientGender | null) ?? null,
        isActive,
        status: (isActive ? 'active' : 'inactive') as PatientStatus
      };
    });
  }, [patientsQuery.data]);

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

  const patientsMeta = patientsQuery.data?.meta;
  const totalEntries = patientsMeta?.total ?? 0;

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

  const dataTable = useDataTable({
    columns,
    data: patients,
    pageSize: ROWS_PER_PAGE,
    serverPagination: {
      page,
      pageSize: ROWS_PER_PAGE,
      total: totalEntries,
      onPageChange: setPage
    },
    initialSorting: sorting,
    sortDescFirst: false,
    onSortingChange: useCallback(
      (updater: Updater<SortingState>) => {
        const next = typeof updater === 'function' ? updater(sorting) : updater;
        setSorting(next);
        setPage(1);
      },
      [sorting]
    )
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setPage(1);
  }, []);

  const handleSortingChange = useCallback((columnId: string) => {
    setSorting((previousSorting) => {
      const currentSort = previousSorting.find((item) => item.id === columnId);
      if (!currentSort) {
        return [{ id: columnId, desc: false }];
      }
      if (!currentSort.desc) {
        return [{ id: columnId, desc: true }];
      }

      return [];
    });
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchTerm('');
    setStatusFilter('all');
    setPage(1);
    dataTable.setSearchQuery('');
    setResetKey((k) => k + 1);
  }, [dataTable]);

  const handleRowClick = useCallback(
    (patientId: string) => {
      router.navigate({ to: '/patients/$patientId', params: { patientId } });
    },
    [router]
  );

  const filtersAreActive =
    normalizedSearchTerm.length > 0 || statusFilter !== 'all';

  return {
    dataTable,
    patients,
    statusMeta,
    searchTerm,
    statusFilter,
    sorting,
    setStatusFilter,
    filtersAreActive,
    handleResetFilters,
    handleSearchChange,
    handleSortingChange,
    resetKey,
    isPlaceholderData: patientsQuery.isPlaceholderData,
    handleRowClick
  };
}
