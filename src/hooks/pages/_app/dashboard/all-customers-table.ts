import { useCallback, useMemo, useState } from 'react';

import { api } from '@/api';
import { useQueries } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { getSortingParams } from '@/hooks/common';
import { formatDate } from '@/utils/common';

const ROWS_PER_PAGE_OPTIONS = [5, 8, 10, 15];
const allCustomersSortFieldMap = {
  name: 'firstName',
  phone: 'phone',
  lastVisit: 'lastVisitAt',
  status: 'status'
} as const;

type AllCustomersSortField = 'firstName' | 'lastVisitAt' | 'phone' | 'status';

export type PatientStatus = 'active' | 'followUp' | 'completed' | 'inactive';

export type FilterStatus = PatientStatus | 'all';

interface PatientBase {
  id: string;
  name: string;
  phone: string;
  status: PatientStatus;
}

interface PatientRow extends PatientBase {
  lastVisit: string;
}

type BadgeVariant = 'success' | 'secondary' | 'outline' | 'destructive';

const PATIENT_STATUS_META: Record<
  PatientStatus,
  { labelKey: string; variant: BadgeVariant }
> = {
  active: {
    labelKey: 'dashboard.allCustomers.status.active',
    variant: 'success'
  },
  followUp: {
    labelKey: 'dashboard.allCustomers.status.followUp',
    variant: 'secondary'
  },
  completed: {
    labelKey: 'dashboard.allCustomers.status.completed',
    variant: 'outline'
  },
  inactive: {
    labelKey: 'dashboard.allCustomers.status.inactive',
    variant: 'destructive'
  }
};

export type AllCustomersTableHook = ReturnType<typeof useAllCustomersTable>;

export function useAllCustomersTable() {
  const { t, i18n } = useTranslation();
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
  const patientsQuery = api.patients.hooks.useGetPatients(
    {
      page,
      limit: rowsPerPage,
      ...(normalizedSearchTerm ? { search: normalizedSearchTerm } : {}),
      ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
      ...(sortingParams.sortBy
        ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
        : {})
    },
    {
      placeholderData: (previousData) => previousData
    }
  );

  const patients = useMemo<PatientBase[]>(() => {
    if (!patientsQuery.data?.data) return [];
    return patientsQuery.data.data.map((patient) => {
      const status =
        patient.status ?? (patient.isActive ? 'active' : 'inactive');
      return {
        id: patient.id,
        name: `${patient.firstName} ${patient.lastName}`.trim(),
        phone: patient.phone ?? '',
        status: status as PatientStatus
      };
    });
  }, [patientsQuery.data]);

  const statusMeta = useMemo(() => {
    return (Object.keys(PATIENT_STATUS_META) as PatientStatus[]).reduce(
      (acc, key) => {
        const meta = PATIENT_STATUS_META[key];
        acc[key] = { label: t(meta.labelKey as never), variant: meta.variant };
        return acc;
      },
      {} as Record<PatientStatus, { label: string; variant: BadgeVariant }>
    );
  }, [t]);

  const lastVisitQueries = useQueries({
    queries: patients.map((patient) => ({
      ...api.appointments.queryOptions.list({
        patientId: patient.id,
        status: 'completed',
        past: true,
        page: 1,
        limit: 1
      }),
      enabled: !!patient.id
    }))
  });

  const lastVisitData = lastVisitQueries.map((query) => query.data);

  const patientsWithLastVisit = useMemo<PatientRow[]>(() => {
    return patients.map((patient, index) => {
      const lastAppointmentStartTime =
        lastVisitData[index]?.data?.[0]?.startTime ?? null;
      const formattedLastVisit =
        lastAppointmentStartTime != null
          ? formatDate(i18n.language, lastAppointmentStartTime)
          : '';
      const lastVisit = formattedLastVisit.trim().length
        ? formattedLastVisit
        : '-';
      return { ...patient, lastVisit };
    });
  }, [i18n.language, lastVisitData, patients]);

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
    patients: patientsWithLastVisit,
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
