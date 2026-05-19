import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  dentistInformation: makeConvexQuery(
    convexApi.clinicOverview.getDentistInformation
  ),

  financialSummary: makeConvexQuery(
    convexApi.clinicOverview.getFinancialSummary
  ),

  financialExpenses: makeConvexQuery(
    convexApi.clinicOverview.listFinancialExpenses
  )
};

