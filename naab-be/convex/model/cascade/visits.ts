import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { listLiveVisitsForPlan } from '../clinical/common';
import { now } from '../../lib/time';
import { requireVisit } from '../clinical/records';
import { syncPatientAccess } from '../authz/patientAccess';
import { recomputeInvoice } from '../billing/recompute';
import {
  getInvoiceForVisit,
  hardDeleteInvoice,
  softDeleteInvoice
} from '../billing/invoices';
import { adjustBranchStock } from '../inventory/stock';

async function restoreVisitStockItems(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  visit: { branchId: Id<'branches'> },
  stockItems: Doc<'visitStockItems'>[]
) {
  await Promise.all(
    stockItems.map((item) =>
      adjustBranchStock(ctx, clinicId, visit.branchId, item.stockItemId, item.quantity)
    )
  );
}

export async function recomputeOwningInvoiceForVisit(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  visit: { _id: Id<'visits'>; treatmentPlanId?: Id<'treatmentPlans'> },
  userId: Id<'users'>
) {
  const invoice = await getInvoiceForVisit(ctx, visit);
  if (invoice) {
    await recomputeInvoice(ctx, clinicId, invoice._id, userId);
  }
  return invoice;
}

export async function cascadeDeleteVisit(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  visitId: Id<'visits'>,
  userId: Id<'users'>
) {
  const visit = await requireVisit(ctx, clinicId, visitId);
  const stockItems = await ctx.db
    .query('visitStockItems')
    .withIndex('by_visit', (q) => q.eq('visitId', visit._id))
    .collect();
  if (visit.status === 'scheduled' || visit.status === 'completed') {
    await restoreVisitStockItems(ctx, clinicId, visit, stockItems);
  }

  const toothTreatments = await ctx.db
    .query('visitToothTreatments')
    .withIndex('by_visit', (q) => q.eq('visitId', visit._id))
    .collect();
  await Promise.all([
    ...stockItems.map((item) => ctx.db.delete(item._id)),
    ...toothTreatments.map((line) => ctx.db.delete(line._id))
  ]);

  await ctx.db.patch(visit._id, { deletedAt: now(), updatedAt: now() });
  await syncPatientAccess(ctx, clinicId, visit.patientId, [visit.dentistId]);

  const invoice = await recomputeOwningInvoiceForVisit(ctx, clinicId, visit, userId);
  if (!invoice) {
    return;
  }
  if (!visit.treatmentPlanId) {
    await hardDeleteInvoice(ctx, invoice._id);
    return;
  }
  if ((await listLiveVisitsForPlan(ctx, visit.treatmentPlanId)).length === 0) {
    await softDeleteInvoice(ctx, invoice._id);
  }
}

export async function handleVisitTerminalStatus(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  visitId: Id<'visits'>,
  status: 'completed' | 'cancelled' | 'no_show',
  userId: Id<'users'>,
  cancellationReason?: string
) {
  const visit = await requireVisit(ctx, clinicId, visitId);
  const timestamp = now();
  await ctx.db.patch(visit._id, {
    status,
    completedAt: status === 'completed' ? timestamp : undefined,
    cancelledAt: status === 'cancelled' ? timestamp : undefined,
    noShowAt: status === 'no_show' ? timestamp : undefined,
    cancellationReason:
      status === 'cancelled' ? cancellationReason : visit.cancellationReason,
    updatedAt: timestamp
  });

  if (status === 'cancelled' || status === 'no_show') {
    const stockItems = await ctx.db
      .query('visitStockItems')
      .withIndex('by_visit', (q) => q.eq('visitId', visit._id))
      .collect();
    await restoreVisitStockItems(ctx, clinicId, visit, stockItems);
  }

  await recomputeOwningInvoiceForVisit(ctx, clinicId, visit, userId);
}
