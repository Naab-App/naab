import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import { rebuildClinicFinancialAggregates } from '../model/financialAggregates';

export const rebuildClinic = internalMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) => {
    await rebuildClinicFinancialAggregates(ctx, args.clinicId);
  }
});
