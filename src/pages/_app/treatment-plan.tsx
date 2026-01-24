import { getRouteApi } from '@tanstack/react-router';

import { Form } from '@/components/common';
import { PageLayout } from '@/components/common/page-layout';
import { TreatmentPlanForm } from '@/components/pages/_app/treatment-plan';
import { useTreatmentPlan } from '@/hooks/pages/_app/treatment-plan';

const routeApi = getRouteApi(
  '/_app/patients_/$patientId/treatment-plans/$treatmentPlanId'
);

export function TreatmentPlanPage() {
  const loaderData = routeApi.useLoaderData();
  const params = routeApi.useParams();
  const treatmentPlan = useTreatmentPlan({
    patientId: params.patientId,
    treatmentPlanId: params.treatmentPlanId,
    patientData: loaderData.patientData,
    treatmentPlanData: loaderData.treatmentPlanData,
    isNewPlan: loaderData.isNewPlan
  });

  return (
    <PageLayout>
      <Form form={treatmentPlan.form} onSubmit={treatmentPlan.onSubmit}>
        <TreatmentPlanForm treatmentPlan={treatmentPlan} />
      </Form>
    </PageLayout>
  );
}
