import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { now } from '../clinical/common';
import { requireTreatmentPlan } from '../clinical/records';
import { syncPatientAccess } from '../authz/patientAccess';
import { recomputeInvoice } from '../billing/recompute';
import {
  getInvoiceByTreatmentPlan,
  hardDeleteInvoice
} from '../billing/invoices';
import { cascadeDeleteVisit } from './visits';

export async function cascadeDeleteTreatmentPlan(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  treatmentPlanId: Id<'treatmentPlans'>,
  userId: Id<'users'>
) {
  const plan = await requireTreatmentPlan(ctx, clinicId, treatmentPlanId);
  const visits = await ctx.db
    .query('visits')
    .withIndex('by_treatment_plan', (q) => q.eq('treatmentPlanId', plan._id))
    .collect();
  for (const visit of visits) {
    if (visit.deletedAt === undefined) {
      await cascadeDeleteVisit(ctx, clinicId, visit._id, userId);
    }
  }

  await ctx.db.patch(plan._id, {
    deletedAt: now(),
    updatedAt: now()
  });
  await syncPatientAccess(ctx, clinicId, plan.patientId, [plan.dentistId]);

  const invoice = await getInvoiceByTreatmentPlan(ctx, plan._id);
  if (invoice) {
    await recomputeInvoice(ctx, clinicId, invoice._id, userId);
    await hardDeleteInvoice(ctx, invoice._id);
  }
}
