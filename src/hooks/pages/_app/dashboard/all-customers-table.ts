import { useMemo, useState } from 'react';

import { appointmentsListQueryOptions } from '@/api/appointments';
import {
  patientDetailQueryOptions,
  patients as patientsApi
} from '@/api/patients';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { formatDate } from '@/utils/common';

const ROWS_PER_PAGE_OPTIONS = [5, 8, 10, 15];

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
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const patientsQuery = patientsApi.useGetPatients();

  const patients = useMemo<PatientBase[]>(() => {
    if (!patientsQuery.data?.data) return [];
    return patientsQuery.data.data.map((patient) => ({
      id: patient.id,
      name: `${patient.firstName} ${patient.lastName}`.trim(),
      phone: patient.phone ?? '',
      status: 'active' as PatientStatus
    }));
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

  const filteredPatients = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    return patients.filter((patient) => {
      const matchesStatus =
        statusFilter === 'all' || patient.status === statusFilter;
      if (!matchesStatus) {
        return false;
      }
      if (!normalizedQuery.length) {
        return true;
      }
      return [patient.name, patient.phone].some((field) =>
        field.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [patients, searchTerm, statusFilter]);

  const paginatedPatients = useMemo<PatientBase[]>(() => {
    const startIndex = (page - 1) * rowsPerPage;
    return filteredPatients.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredPatients, page, rowsPerPage]);

  const lastVisitQueries = useQueries({
    queries: paginatedPatients.map((patient) => ({
      ...appointmentsListQueryOptions({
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
    return paginatedPatients.map((patient, index) => {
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
  }, [i18n.language, lastVisitData, paginatedPatients]);

  const hasResults = filteredPatients.length > 0;
  const totalPages = hasResults
    ? Math.ceil(filteredPatients.length / rowsPerPage)
    : 1;
  const startEntry = hasResults ? (page - 1) * rowsPerPage + 1 : 0;
  const endEntry = hasResults
    ? Math.min(page * rowsPerPage, filteredPatients.length)
    : 0;
  const filtersAreActive =
    searchTerm.trim().length > 0 || statusFilter !== 'all';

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

  const goToPreviousPage = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const goToNextPage = () => {
    setPage((current) => Math.min(totalPages, current + 1));
  };

  const handleRowHover = (patientId: string) => {
    queryClient.prefetchQuery(patientDetailQueryOptions(patientId));
    router.preloadRoute({ to: '/patients/$patientId', params: { patientId } });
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
    filteredCount: filteredPatients.length,
    isLoading: patientsQuery.isLoading,
    handleRowHover,
    handleRowClick
  };
}
