import { useQuery } from '@tanstack/react-query';

import { patientsListQueryOptions } from '@/api/patients';
import { PageLayout } from '@/components/common/page-layout';
import { PatientsTable } from '@/components/pages/_app/patients';
import { usePatients } from '@/hooks/pages/_app/patients';

export function PatientsPage() {
  // Data is guaranteed to be in cache from route loader
  const { data: patientsData } = useQuery(patientsListQueryOptions());
  const patients = usePatients({ patientsData: patientsData ?? [] });
  const patientsTableProps = { patients };

  return (
    <PageLayout>
      <PatientsTable props={patientsTableProps} />
    </PageLayout>
  );
}
