import { useMemo, useState } from 'react';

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

const PATIENT_STATUS_META: Record<
  PatientStatus,
  { label: string; badge: string }
> = {
  active: {
    label: 'خطة علاجية نشطة',
    badge: 'bg-[var(--success-bg)] text-[var(--success)]'
  },
  followUp: {
    label: 'ينتظر جلسة متابعة',
    badge: 'bg-secondary text-secondary-foreground'
  },
  completed: {
    label: 'أنهى الخطة العلاجية',
    badge: 'bg-background-muted text-text-primary'
  },
  inactive: {
    label: 'غير نشط حالياً',
    badge: 'bg-[var(--error-bg)] text-[var(--error)]'
  }
};

const PATIENTS: Patient[] = [
  {
    id: 'CL-1023',
    name: 'أحمد الراشد',
    email: 'ahmad.alrashid@clinic.com',
    phone: '+966 55 123 4567',
    status: 'active'
  },
  {
    id: 'CL-1034',
    name: 'سارة المطيري',
    email: 'sarah.mutairi@clinic.com',
    phone: '+966 50 221 9483',
    status: 'followUp'
  },
  {
    id: 'CL-1042',
    name: 'ليان العنزي',
    email: 'lian.enezi@clinic.com',
    phone: '+966 53 877 1350',
    status: 'completed'
  },
  {
    id: 'CL-1058',
    name: 'يوسف العبدالله',
    email: 'yousef.abdullah@clinic.com',
    phone: '+966 59 883 0945',
    status: 'active'
  },
  {
    id: 'CL-1089',
    name: 'هند الشمري',
    email: 'hind.alshammari@clinic.com',
    phone: '+966 52 774 6601',
    status: 'inactive'
  },
  {
    id: 'CL-1101',
    name: 'مازن السبيعي',
    email: 'mazen.alsubaie@clinic.com',
    phone: '+966 53 203 4410',
    status: 'followUp'
  },
  {
    id: 'CL-1110',
    name: 'ريما الدوسري',
    email: 'reema.aldosari@clinic.com',
    phone: '+966 54 112 3045',
    status: 'completed'
  },
  {
    id: 'CL-1132',
    name: 'نوف الزهراني',
    email: 'nouf.alzahrani@clinic.com',
    phone: '+966 51 885 3008',
    status: 'active'
  },
  {
    id: 'CL-1188',
    name: 'ريان التركي',
    email: 'rayyan.alturki@clinic.com',
    phone: '+966 54 667 2940',
    status: 'followUp'
  },
  {
    id: 'CL-1203',
    name: 'دانية الغامدي',
    email: 'dania.alghamdi@clinic.com',
    phone: '+966 58 992 3460',
    status: 'completed'
  },
  {
    id: 'CL-1214',
    name: 'مشعل القحطاني',
    email: 'meshail.alqahtani@clinic.com',
    phone: '+966 55 304 8891',
    status: 'inactive'
  },
  {
    id: 'CL-1222',
    name: 'لجين الحربي',
    email: 'lojein.alharbi@clinic.com',
    phone: '+966 56 743 9825',
    status: 'active'
  },
  {
    id: 'CL-1235',
    name: 'طارق الحسن',
    email: 'tariq.alhassan@clinic.com',
    phone: '+966 55 735 4421',
    status: 'followUp'
  },
  {
    id: 'CL-1244',
    name: 'ميادة الأنصاري',
    email: 'mayada.alansari@clinic.com',
    phone: '+966 55 120 0544',
    status: 'completed'
  },
  {
    id: 'CL-1250',
    name: 'جواد العمر',
    email: 'jawad.alomr@clinic.com',
    phone: '+966 58 555 2033',
    status: 'active'
  }
];

export type AllCustomersTableHook = ReturnType<typeof useAllCustomersTable>;

export function useAllCustomersTable() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [rowsPerPage, setRowsPerPage] = useState(8);
  const [page, setPage] = useState(1);
  const [selectedPatients, setSelectedPatients] = useState<Set<string>>(
    () => new Set()
  );

  const filteredPatients = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    return PATIENTS.filter((patient) => {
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
  }, [searchTerm, statusFilter]);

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
    statusMeta: PATIENT_STATUS_META,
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
