import { useState } from 'react';

import { api } from '@/api';

import { PageLayout } from '@/components/common/page-layout';
import { PatientsTable } from '@/components/pages/_app/patients';
import { usePatients } from '@/hooks/pages/_app/patients';

export function PatientsPage() {
  const [search, setSearch] = useState('');
  const { data: patientsData } = api.patients.useGetPatients(
    search ? { search } : undefined
  );
  const patients = usePatients({
    patientsData: patientsData ?? {
      data: [],
      meta: {
        total: 0,
        page: 1,
        limit: 100,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false
      }
    },
    onSearchChange: setSearch
  });
  return (
    <PageLayout>
      <PatientsTable patients={patients} />
    </PageLayout>
  );
}
