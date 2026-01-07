import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { appointmentsListQueryOptions } from '@/api/appointments';
import { patientDetailQueryOptions, patients as patientsApi } from '@/api/patients';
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

const PATIENT_STATUS_META: Record<
  PatientStatus,
  { labelKey: string; badge: string }
> = {
  active: {
    labelKey: 'dashboard.allCustomers.status.active',
    badge: 'bg-[var(--success-bg)] text-[var(--success)]'
  },
  followUp: {
    labelKey: 'dashboard.allCustomers.status.followUp',
    badge: 'bg-secondary text-secondary-foreground'
  },
  completed: {
    labelKey: 'dashboard.allCustomers.status.completed',
    badge: 'bg-background-muted text-text-primary'
  },
  inactive: {
    labelKey: 'dashboard.allCustomers.status.inactive',
    badge: 'bg-[var(--error-bg)] text-[var(--error)]'
  }
};

export type AllCustomersTableHook = ReturnType<typeof useAllCustomersTable>;

export function useAllCustomersTable() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [rowsPerPage, setRowsPerPage] = useState(8);
  const [page, setPage] = useState(1);
  const [selectedPatients, setSelectedPatients] = useState<Set<string>>(
    () => new Set()
  );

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
        acc[key] = { label: t(meta.labelKey as never), badge: meta.badge };
        return acc;
      },
      {} as Record<PatientStatus, { label: string; badge: string }>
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

  const filteredPatientIds = useMemo(
    () => filteredPatients.map((patient) => patient.id),
    [filteredPatients]
  );

  const validSelectedPatients = useMemo(() => {
    const filteredSet = new Set(filteredPatientIds);
    const validIds = new Set<string>();
    selectedPatients.forEach((id) => {
      if (filteredSet.has(id)) {
        validIds.add(id);
      }
    });
    return validIds;
  }, [selectedPatients, filteredPatientIds]);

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

  const patientsWithLastVisit = useMemo<PatientRow[]>(() => {
    return paginatedPatients.map((patient, index) => {
      const lastAppointmentStartTime =
        lastVisitQueries[index]?.data?.data?.[0]?.startTime ?? null;
      const formattedLastVisit =
        lastAppointmentStartTime != null
          ? formatDate(i18n.language, lastAppointmentStartTime)
          : '';
      const lastVisit = formattedLastVisit.trim().length ? formattedLastVisit : '—';
      return { ...patient, lastVisit };
    });
  }, [i18n.language, lastVisitQueries, paginatedPatients]);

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

  const isAllSelected =
    hasResults &&
    validSelectedPatients.size > 0 &&
    validSelectedPatients.size === filteredPatients.length;
  const isIndeterminate =
    validSelectedPatients.size > 0 &&
    validSelectedPatients.size < filteredPatients.length;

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
    setSelectedPatients(new Set());
  };

  const handleRowSelection = (patientId: string, checked: boolean) => {
    setSelectedPatients((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(patientId);
      } else {
        next.delete(patientId);
      }
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedPatients(new Set(filteredPatientIds));
      return;
    }
    setSelectedPatients(new Set());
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
    handleSelectAll,
    handleRowSelection,
    isAllSelected,
    isIndeterminate,
    selectedPatients: validSelectedPatients,
    isLoading: patientsQuery.isLoading,
    handleRowHover
  };
}
