import { appointmentsListQueryOptions } from '@/api/appointments';
import { branchesListQueryOptions } from '@/api/branches';
import { dentistsListQueryOptions } from '@/api/dentists';
import { patientDetailQueryOptions } from '@/api/patients';
import {
  treatmentPlanDetailQueryOptions,
  treatmentPlansListQueryOptions
} from '@/api/treatment-plans';
import { createFileRoute } from '@tanstack/react-router';

import { TreatmentPlanPage } from '@/pages/_app/treatment-plan';
import { handleResourceNotFound } from '@/utils/common';

// This route renders the TreatmentPlanPage directly without nesting
export const Route = createFileRoute(
  '/_app/treatment-plan/$patientId/$treatmentPlanId'
)({
  validateSearch: (search: Record<string, unknown>) => ({
    addVisit: search.addVisit === true || search.addVisit === 'true',
    scrollToAppointment: typeof search.scrollToAppointment === 'string' ? search.scrollToAppointment : undefined
  }),
  loader: async ({ context, params }) => {
    const { patientId, treatmentPlanId } = params;
    const isNewPlan = treatmentPlanId === 'new';

    // Prefetch common data
    context.queryClient.prefetchQuery(branchesListQueryOptions());
    context.queryClient.prefetchQuery(dentistsListQueryOptions());
    context.queryClient.prefetchQuery(
      appointmentsListQueryOptions({ patientId, limit: 100 })
    );

    // Ensure patient exists
    const patientData = await handleResourceNotFound(
      () =>
        context.queryClient.ensureQueryData(
          patientDetailQueryOptions(patientId)
        ),
      'patient'
    );

    // If editing, fetch the treatment plan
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

    // Prefetch treatment plans list for cache
    context.queryClient.prefetchQuery(
      treatmentPlansListQueryOptions({ patientId })
    );

    return { patientData, treatmentPlanData, isNewPlan };
  },
  component: TreatmentPlanPage
});
