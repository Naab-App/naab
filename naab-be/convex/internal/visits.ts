import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import { recomputePatient } from '../model/billing/recompute';

export const recomputePatientAfterVisitDelete = internalMutation({
  args: {
    clinicId: v.id('clinics'),
    patientId: v.id('patients')
  },
  handler: async (ctx, args) => {
    await recomputePatient(ctx, args.clinicId, args.patientId);
  }
});
