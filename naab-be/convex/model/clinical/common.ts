import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export function now() {
  return Date.now();
}

export function patientName(patient: Pick<Doc<'patients'>, 'fullName'>) {
  return patient.fullName.trim();
}

function getVisitStartSortTimestamp(
  visit: Pick<Doc<'visits'>, 'scheduledAt' | 'createdAt'>
) {
  return visit.scheduledAt ?? visit.createdAt;
}

export async function listLiveVisitsForPlan(
  ctx: ReadCtx,
  treatmentPlanId: Id<'treatmentPlans'>
) {
  const visits = await ctx.db
    .query('visits')
    .withIndex('by_treatment_plan', (q) => q.eq('treatmentPlanId', treatmentPlanId))
    .collect();

  return visits
    .filter((visit) => visit.deletedAt === undefined)
    .sort(
      (left, right) =>
        getVisitStartSortTimestamp(left) - getVisitStartSortTimestamp(right) ||
        left.createdAt - right.createdAt ||
        left._creationTime - right._creationTime
    );
}

export function getTreatmentPlanSortCreatedAt(
  plan: Pick<Doc<'treatmentPlans'>, 'createdAt'>,
  visits: Array<Pick<Doc<'visits'>, 'createdAt'>>
) {
  return visits.reduce(
    (oldestCreatedAt, visit) => Math.min(oldestCreatedAt, visit.createdAt),
    plan.createdAt
  );
}

export async function listLivePaymentsForInvoice(
  ctx: ReadCtx,
  invoiceId: Id<'invoices'>
) {
  return await ctx.db
    .query('payments')
    .withIndex('by_invoice', (q) => q.eq('invoiceId', invoiceId))
    .collect();
}
