import { api } from '@/api';
import type { TreatmentPlanResponse } from '@/api/treatment-plans/types';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { createFileRoute } from '@tanstack/react-router';

import { TreatmentPlanPage } from '@/pages/_app/treatment-plan';
import { handleResourceNotFound } from '@/utils/common';

const DENTISTS_SUMMARY_PARAMS = { page: 1, limit: 100 } as const;
const BRANCHES_PARAMS = { limit: 100, isActive: true } as const;

function prefetchStockAvailability(branchId: string) {
  queryClient.prefetchQuery(
    api.stock.queryOptions.list({ branchId, limit: 1 })
  );
}

function prefetchProcedureStockItems(
  treatmentPlanId: string,
  procedures: NonNullable<TreatmentPlanResponse['procedures']>
) {
  for (const procedure of procedures) {
    queryClient.prefetchQuery(
      api.treatmentPlans.queryOptions.procedureStockItems(
        treatmentPlanId,
        procedure.id
      )
    );
  }
}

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

    const [patientData, treatmentPlanData, , branchesData] = await Promise.all([
      handleResourceNotFound(
        () =>
          queryClient.ensureQueryData(
            api.patients.queryOptions.detail(patientId)
          ),
        'patient'
      ),
      isNewPlan
        ? Promise.resolve(null)
        : handleResourceNotFound(
            () =>
              queryClient.fetchQuery(
                api.treatmentPlans.queryOptions.detail(treatmentPlanId)
              ),
            'treatment-plan'
          ),
      queryClient.ensureQueryData(
        api.dentists.queryOptions.summary(DENTISTS_SUMMARY_PARAMS)
      ),
      queryClient.ensureQueryData(
        api.branches.queryOptions.list(BRANCHES_PARAMS)
      )
    ]);

    if (!isNewPlan && treatmentPlanData) {
      const branchId = (treatmentPlanData as { branchId?: string | null })
        ?.branchId;

      if (branchId) {
        prefetchStockAvailability(branchId);
      }

      if (treatmentPlanData.procedures?.length) {
        prefetchProcedureStockItems(treatmentPlanId, treatmentPlanData.procedures);
      }
    } else {
      const branches = branchesData?.data;
      const defaultBranch = branches?.find(
        (b: { isMain?: boolean }) => b.isMain
      );
      const fallbackBranchId = defaultBranch?.id ?? branches?.[0]?.id;

      if (fallbackBranchId) {
        prefetchStockAvailability(fallbackBranchId);
      }
    }

    return { patientData, treatmentPlanData, isNewPlan };
  },
  component: TreatmentPlanPage
});
