import { getRouteApi } from '@tanstack/react-router';

import { Form } from '@/components/common';
import { PageLayout } from '@/components/common/page-layout';
import { TreatmentPlanForm } from '@/components/pages/_app/treatment-plan';
import { useTreatmentPlan } from '@/hooks/pages/_app/treatment-plan';

const routeApi = getRouteApi(
  '/_app/treatment-plan/$patientId/$treatmentPlanId'
);

export function TreatmentPlanPage() {
  const loaderData = routeApi.useLoaderData();
  const params = routeApi.useParams();
  const search = routeApi.useSearch();
  const treatmentPlan = useTreatmentPlan({
    patientId: params.patientId,
    treatmentPlanId: params.treatmentPlanId,
    patientData: loaderData.patientData,
    treatmentPlanData: loaderData.treatmentPlanData,
    isNewPlan: loaderData.isNewPlan,
    addVisit: search.addVisit,
    visitDateTime: search.visitDateTime,
    visitDuration: search.visitDuration
  });

  return (
    <PageLayout>
      <Form form={treatmentPlan.form} onSubmit={treatmentPlan.onSubmit}>
        <TreatmentPlanForm treatmentPlan={treatmentPlan} />
      </Form>
    </PageLayout>
  );
}
