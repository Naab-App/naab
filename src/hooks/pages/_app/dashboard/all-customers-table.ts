import { useCallback, useMemo, useState } from 'react';

import { useRouter } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { getSortingParams } from '@/hooks/common';

const ROWS_PER_PAGE_OPTIONS = [5, 8, 10, 15];
const allCustomersSortFieldMap = {
  name: 'firstName',
  phone: 'phone',
  status: 'status'
} as const;

type AllCustomersSortField = 'firstName' | 'phone' | 'status';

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

export type AllCustomersTableHook = ReturnType<typeof useAllCustomersTable>;

export function useAllCustomersTable() {
  const { t } = useTranslation();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([]);

  const normalizedSearchTerm = searchTerm.trim();
  const sortingParams = getSortingParams<AllCustomersSortField>(
    sorting,
    allCustomersSortFieldMap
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
      limit: rowsPerPage,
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
  const currentPage = patientsMeta?.page ?? page;
  const pageSize = patientsMeta?.limit ?? rowsPerPage;
  const hasResults = totalEntries > 0;
  const totalPages = Math.max(patientsMeta?.totalPages ?? 1, 1);
  const startEntry = hasResults ? (currentPage - 1) * pageSize + 1 : 0;
  const endEntry = hasResults
    ? Math.min(currentPage * pageSize, totalEntries)
    : 0;
  const filtersAreActive =
    normalizedSearchTerm.length > 0 || statusFilter !== 'all';

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(1);
  };

  const handleStatusFilterChange = (value: FilterStatus) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleRowsPerPageChange = (value: number) => {
    setRowsPerPage(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPage(1);
  };

  const handleSortingChange = useCallback((columnId: string) => {
    setSorting((prev) => {
      const current = prev.find((entry) => entry.id === columnId);
      if (!current) {
        return [{ id: columnId, desc: false }];
      }
      if (!current.desc) {
        return [{ id: columnId, desc: true }];
      }
      return [];
    });
    setPage(1);
  }, []);

  const goToPreviousPage = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const goToNextPage = () => {
    setPage((current) => Math.min(totalPages, current + 1));
  };

  const handleRowClick = (patientId: string) => {
    router.navigate({ to: '/patients/$patientId', params: { patientId } });
  };

  return {
    patients,
    statusMeta,
    searchTerm,
    statusFilter,
    rowsPerPage,
    rowsPerPageOptions: ROWS_PER_PAGE_OPTIONS,
    sorting,
    handleSortingChange,
    filtersAreActive,
    handleSearchChange,
    handleStatusFilterChange,
    handleRowsPerPageChange,
    handleResetFilters,
    hasResults,
    page,
    totalPages,
    goToPreviousPage,
    goToNextPage,
    startEntry,
    endEntry,
    filteredCount: totalEntries,
    isLoading: patientsQuery.isLoading,
    isFetching: patientsQuery.isFetching,
    isPlaceholderData: patientsQuery.isPlaceholderData,
    handleRowClick
  };
}
