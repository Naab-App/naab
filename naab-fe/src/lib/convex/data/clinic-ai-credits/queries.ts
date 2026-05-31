import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  adminSnapshot: makeConvexQuery(
    convexApi.clinicAiCredits.adminGetClinicAiCredits,
    {
      ids: { clinicId: 'clinics' }
    }
  ),

  adminLedger: makeConvexQuery(
    convexApi.clinicAiCredits.adminListClinicAiUsageLedger,
    {
      ids: { clinicId: 'clinics' }
    }
  )
};
