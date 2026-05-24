import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

type VisitSortFields = Pick<
  Doc<'visits'>,
  'scheduledAt' | 'createdAt' | '_creationTime'
>;

function compareVisits(left: VisitSortFields, right: VisitSortFields) {
  return (
    (left.scheduledAt ?? left.createdAt) - (right.scheduledAt ?? right.createdAt) ||
    left.createdAt - right.createdAt ||
    left._creationTime - right._creationTime
  );
}

export function patientName(patient: Pick<Doc<'patients'>, 'fullName'>) {
  return patient.fullName.trim();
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
    .sort(compareVisits);
}

export function getTreatmentPlanSortCreatedAt(
  plan: Pick<Doc<'treatmentPlans'>, 'createdAt'>,
  visits: Array<Pick<Doc<'visits'>, 'createdAt'>>
) {
  return Math.min(plan.createdAt, ...visits.map((visit) => visit.createdAt));
}
