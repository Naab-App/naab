import { v } from "convex/values";
import { clinicMutation, clinicQuery } from "./functions";
import {
  createTreatmentPlan,
  createTreatmentPlanArgs,
  getDetailedTreatmentPlan,
  listDetailedTreatmentPlans,
  removeTreatmentPlan,
  treatmentPlanDetailedListArgs,
  updateTreatmentPlan,
  updateTreatmentPlanArgs,
} from "./model/treatmentPlans";

export const listDetailed = clinicQuery({
  args: treatmentPlanDetailedListArgs,
  handler: async (ctx, args) => listDetailedTreatmentPlans(ctx, args),
});

export const getDetailed = clinicQuery({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
  },
  handler: async (ctx, args) =>
    getDetailedTreatmentPlan(ctx, args.treatmentPlanId),
});

export const create = clinicMutation({
  args: createTreatmentPlanArgs,
  handler: async (ctx, args) => createTreatmentPlan(ctx, args),
});

export const update = clinicMutation({
  args: updateTreatmentPlanArgs,
  handler: async (ctx, args) => updateTreatmentPlan(ctx, args),
});

export const remove = clinicMutation({
  args: {
    treatmentPlanId: v.id("treatmentPlans"),
  },
  handler: async (ctx, args) => removeTreatmentPlan(ctx, args.treatmentPlanId),
});
