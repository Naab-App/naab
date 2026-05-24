import { v } from 'convex/values';
import { internalMutation, internalQuery } from '../_generated/server';
import {
  auditTreatmentPlanMigration,
  repairTreatmentPlanMigration
} from '../model/treatmentPlanMigration';

export const audit = internalQuery({
  args: {
    clinicId: v.optional(v.id('clinics')),
    sampleLimit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    return await auditTreatmentPlanMigration(ctx, {
      clinicId: args.clinicId,
      sampleLimit: args.sampleLimit
    });
  }
});

export const repair = internalMutation({
  args: {
    clinicId: v.optional(v.id('clinics'))
  },
  handler: async (ctx, args) => {
    return await repairTreatmentPlanMigration(ctx, {
      clinicId: args.clinicId
    });
  }
});
