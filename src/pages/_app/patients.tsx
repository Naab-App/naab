import { useQuery } from '@tanstack/react-query';

import { patientsListQueryOptions } from '@/api/patients';
import { PageLayout } from '@/components/common/page-layout';
import { PatientsTable } from '@/components/pages/_app/patients';
import { usePatients } from '@/hooks/pages/_app/patients';

export function PatientsPage() {
  const { data: patientsData } = useQuery(patientsListQueryOptions());
  const patients = usePatients({ patientsData: patientsData ?? [] });
  return (
    <PageLayout>
      <PatientsTable props={{ patients }} />
    </PageLayout>
  );
}
