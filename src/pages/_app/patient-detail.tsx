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
  const isTeethDiagramTab = patientDetail.activeTab === 'teeth-diagram';

  return (
    <PageLayout>
      <div className="flex flex-col h-full w-full">
        {!isTeethDiagramTab && <PatientHeader patientDetail={patientDetail} />}
        <div className="flex-1 min-h-0">
          <PatientTabs patientDetail={patientDetail} />
        </div>
      </div>
    </PageLayout>
  );
}
