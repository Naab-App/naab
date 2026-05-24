import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { listLiveVisitsForPlan } from '../clinical/common';
import { now } from '../../lib/time';
import { requireTreatmentPlan } from '../clinical/records';
import { syncPatientAccess } from '../authz/patientAccess';
import { hardDeleteInvoice } from '../billing/invoices';
import { cascadeDeleteVisit } from './visits';

export async function cascadeDeleteTreatmentPlan(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  treatmentPlanId: Id<'treatmentPlans'>,
  userId: Id<'users'>
) {
  const plan = await requireTreatmentPlan(ctx, clinicId, treatmentPlanId);
  for (const visit of await listLiveVisitsForPlan(ctx, plan._id)) {
    await cascadeDeleteVisit(ctx, clinicId, visit._id, userId);
  }

  await ctx.db.patch(plan._id, {
    deletedAt: now(),
    updatedAt: now()
  });
  await syncPatientAccess(ctx, clinicId, plan.patientId, [plan.dentistId]);

  const invoices = await ctx.db
    .query('invoices')
    .withIndex('by_treatment_plan', (q) => q.eq('treatmentPlanId', plan._id))
    .collect();
  for (const invoice of invoices) {
    await hardDeleteInvoice(ctx, invoice._id);
  }
}
