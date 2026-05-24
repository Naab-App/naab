import type { Doc } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { listLiveVisitsForPlan } from '../clinical/common';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export async function listInvoiceLiveVisits(
  ctx: ReadCtx,
  invoice: Pick<Doc<'invoices'>, 'treatmentPlanId' | 'visitId'>
) {
  if (invoice.treatmentPlanId) {
    return await listLiveVisitsForPlan(ctx, invoice.treatmentPlanId);
  }
  if (!invoice.visitId) {
    return [];
  }

  const visit = await ctx.db.get(invoice.visitId);
  return visit && visit.deletedAt === undefined ? [visit] : [];
}
