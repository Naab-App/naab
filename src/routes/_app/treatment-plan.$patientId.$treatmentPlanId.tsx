import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { createFileRoute } from '@tanstack/react-router';

import { TreatmentPlanPage } from '@/pages/_app/treatment-plan';
import { handleResourceNotFound } from '@/utils/common';

export const Route = createFileRoute(
  '/_app/treatment-plan/$patientId/$treatmentPlanId'
)({
  validateSearch: (search: Record<string, unknown>) => ({
    addVisit: search.addVisit === true || search.addVisit === 'true',
    visitDateTime:
      typeof search.visitDateTime === 'string'
        ? search.visitDateTime
        : undefined,
    visitDuration:
      typeof search.visitDuration === 'string'
        ? search.visitDuration
        : undefined
  }),
  loader: async ({ params }) => {
    const { patientId, treatmentPlanId } = params;
    const isNewPlan = treatmentPlanId === 'new';

    const patientData = await handleResourceNotFound(
      () =>
        queryClient.ensureQueryData(api.patients.queryOptions.detail(patientId)),
      'patient'
    );

    let treatmentPlanData = null;
    if (!isNewPlan) {
      treatmentPlanData = await handleResourceNotFound(
        () =>
          queryClient.fetchQuery(
            api.treatmentPlans.queryOptions.detail(treatmentPlanId)
          ),
        'treatment-plan'
      );
    }

    return { patientData, treatmentPlanData, isNewPlan };
  },
  component: TreatmentPlanPage
});
