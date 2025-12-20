import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

const ROWS_PER_PAGE_OPTIONS = [5, 8, 10, 15];

export type PatientStatus = 'active' | 'followUp' | 'completed' | 'inactive';

export type FilterStatus = PatientStatus | 'all';

interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: PatientStatus;
}

interface PatientSeed extends Omit<Patient, 'name'> {
  nameKey: string;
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

const PATIENTS: PatientSeed[] = [
  {
    id: 'CL-1023',
    nameKey: 'dashboard.allCustomers.sampleNames.ahmadAlRashid',
    email: 'ahmad.alrashid@clinic.com',
    phone: '+966 55 123 4567',
    status: 'active'
  },
  {
    id: 'CL-1034',
    nameKey: 'dashboard.allCustomers.sampleNames.sarahAlMutairi',
    email: 'sarah.mutairi@clinic.com',
    phone: '+966 50 221 9483',
    status: 'followUp'
  },
  {
    id: 'CL-1042',
    nameKey: 'dashboard.allCustomers.sampleNames.lianAlEnezi',
    email: 'lian.enezi@clinic.com',
    phone: '+966 53 877 1350',
    status: 'completed'
  },
  {
    id: 'CL-1058',
    nameKey: 'dashboard.allCustomers.sampleNames.yousefAlAbdullah',
    email: 'yousef.abdullah@clinic.com',
    phone: '+966 59 883 0945',
    status: 'active'
  },
  {
    id: 'CL-1089',
    nameKey: 'dashboard.allCustomers.sampleNames.hindAlShammari',
    email: 'hind.alshammari@clinic.com',
    phone: '+966 52 774 6601',
    status: 'inactive'
  },
  {
    id: 'CL-1101',
    nameKey: 'dashboard.allCustomers.sampleNames.mazenAlSubaie',
    email: 'mazen.alsubaie@clinic.com',
    phone: '+966 53 203 4410',
    status: 'followUp'
  },
  {
    id: 'CL-1110',
    nameKey: 'dashboard.allCustomers.sampleNames.reemaAlDosari',
    email: 'reema.aldosari@clinic.com',
    phone: '+966 54 112 3045',
    status: 'completed'
  },
  {
    id: 'CL-1132',
    nameKey: 'dashboard.allCustomers.sampleNames.noufAlZahrani',
    email: 'nouf.alzahrani@clinic.com',
    phone: '+966 51 885 3008',
    status: 'active'
  },
  {
    id: 'CL-1188',
    nameKey: 'dashboard.allCustomers.sampleNames.rayyanAlTurki',
    email: 'rayyan.alturki@clinic.com',
    phone: '+966 54 667 2940',
    status: 'followUp'
  },
  {
    id: 'CL-1203',
    nameKey: 'dashboard.allCustomers.sampleNames.daniaAlGhamdi',
    email: 'dania.alghamdi@clinic.com',
    phone: '+966 58 992 3460',
    status: 'completed'
  },
  {
    id: 'CL-1214',
    nameKey: 'dashboard.allCustomers.sampleNames.meshaelAlQahtani',
    email: 'meshail.alqahtani@clinic.com',
    phone: '+966 55 304 8891',
    status: 'inactive'
  },
  {
    id: 'CL-1222',
    nameKey: 'dashboard.allCustomers.sampleNames.lujeinAlHarbi',
    email: 'lojein.alharbi@clinic.com',
    phone: '+966 56 743 9825',
    status: 'active'
  },
  {
    id: 'CL-1235',
    nameKey: 'dashboard.allCustomers.sampleNames.tariqAlHassan',
    email: 'tariq.alhassan@clinic.com',
    phone: '+966 55 735 4421',
    status: 'followUp'
  },
  {
    id: 'CL-1244',
    nameKey: 'dashboard.allCustomers.sampleNames.mayadaAlAnsari',
    email: 'mayada.alansari@clinic.com',
    phone: '+966 55 120 0544',
    status: 'completed'
  },
  {
    id: 'CL-1250',
    nameKey: 'dashboard.allCustomers.sampleNames.jawadAlOmr',
    email: 'jawad.alomr@clinic.com',
    phone: '+966 58 555 2033',
    status: 'active'
  }
];

export type AllCustomersTableHook = ReturnType<typeof useAllCustomersTable>;

export function useAllCustomersTable() {
  const { t, i18n } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [rowsPerPage, setRowsPerPage] = useState(8);
  const [page, setPage] = useState(1);
  const [selectedPatients, setSelectedPatients] = useState<Set<string>>(
    () => new Set()
  );

  const patients = useMemo<Patient[]>(
    () =>
      PATIENTS.map((patient) => ({
        id: patient.id,
        name: t(patient.nameKey as never),
        email: patient.email,
        phone: patient.phone,
        status: patient.status
      })),
    [t, i18n.language]
  );

  const statusMeta = useMemo(() => {
    return Object.fromEntries(
      Object.entries(PATIENT_STATUS_META).map(([key, meta]) => [
        key,
        { label: t(meta.labelKey as never), badge: meta.badge }
      ])
    ) as Record<PatientStatus, { label: string; badge: string }>;
  }, [t, i18n.language]);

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
      return [patient.id, patient.name, patient.email, patient.phone].some(
        (field) => field.toLowerCase().includes(normalizedQuery)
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

  const paginatedPatients = useMemo(() => {
    const startIndex = (page - 1) * rowsPerPage;
    return filteredPatients.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredPatients, page, rowsPerPage]);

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

  return {
    patients: paginatedPatients,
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
    selectedPatients: validSelectedPatients
  };
}
