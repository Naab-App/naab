import { getRouteApi } from '@tanstack/react-router';

import { PageLayout } from '@/components/common/page-layout';
import {
  PatientHeader,
  PatientTabs
} from '@/components/pages/_app/patient-detail';
import { usePatientDetail } from '@/hooks/pages/_app/patient-detail';

const routeApi = getRouteApi('/_app/patients_/$patientId');

export function PatientDetailPage() {
  const loaderData = routeApi.useLoaderData();
  const patientDetail = usePatientDetail(loaderData);

  const patientHeaderProps = { patientDetail };
  const patientTabsProps = { patientDetail };

  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full">
        <PatientHeader props={patientHeaderProps} />
        <div className="flex-1 min-h-0">
          <PatientTabs props={patientTabsProps} />
        </div>
      </div>
    </PageLayout>
  );
}
