import { getRouteApi } from '@tanstack/react-router';

import { PageLayout } from '@/components/common/page-layout';
import { PatientsTable } from '@/components/pages/_app/patients';
import { usePatients } from '@/hooks/pages/_app/patients';

const routeApi = getRouteApi('/_app/patients');

export function PatientsPage() {
  const loaderData = routeApi.useLoaderData();
  const patients = usePatients(loaderData);
  const patientsTableProps = { patients };

  return (
    <PageLayout>
      <PatientsTable props={patientsTableProps} />
    </PageLayout>
  );
}
