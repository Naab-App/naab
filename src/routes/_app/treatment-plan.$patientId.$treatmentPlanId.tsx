import { patientDetailQueryOptions } from '@/api/patients';
import { treatmentPlanDetailQueryOptions } from '@/api/treatment-plans';
import { createFileRoute } from '@tanstack/react-router';

import { TreatmentPlanPage } from '@/pages/_app/treatment-plan';
import { handleResourceNotFound } from '@/utils/common';

export const Route = createFileRoute(
  '/_app/treatment-plan/$patientId/$treatmentPlanId'
)({
  validateSearch: (search: Record<string, unknown>) => ({
    addVisit: search.addVisit === true || search.addVisit === 'true'
  }),
  loader: async ({ context, params }) => {
    const { patientId, treatmentPlanId } = params;
    const isNewPlan = treatmentPlanId === 'new';

    const patientData = await handleResourceNotFound(
      () =>
        context.queryClient.ensureQueryData(
          patientDetailQueryOptions(patientId)
        ),
      'patient'
    );

    let treatmentPlanData = null;
    if (!isNewPlan) {
      treatmentPlanData = await handleResourceNotFound(
        () =>
          context.queryClient.ensureQueryData(
            treatmentPlanDetailQueryOptions(treatmentPlanId)
          ),
        'treatment-plan'
      );
    }

    return { patientData, treatmentPlanData, isNewPlan };
  },
  component: TreatmentPlanPage
});
