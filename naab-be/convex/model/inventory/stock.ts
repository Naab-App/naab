import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { now } from '../../lib/time';
import { requireBranch, requireStockItem } from '../clinical/records';

type DbCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

export function getBranchStock(
  ctx: DbCtx,
  branchId: Id<'branches'>,
  stockItemId: Id<'stockItems'>
) {
  return ctx.db
    .query('branchStock')
    .withIndex('by_branch_and_stock_item', (q) =>
      q.eq('branchId', branchId).eq('stockItemId', stockItemId)
    )
    .unique();
}

export async function adjustBranchStock(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  branchId: Id<'branches'>,
  stockItemId: Id<'stockItems'>,
  delta: number
) {
  await Promise.all([
    requireBranch(ctx, clinicId, branchId),
    requireStockItem(ctx, clinicId, stockItemId),
  ]);

  const existing = await getBranchStock(ctx, branchId, stockItemId);
  const nextQuantity = (existing?.physicalQuantity ?? 0) + delta;
  if (nextQuantity < 0) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_STOCK);
  }

  const timestamp = now();
  if (existing) {
    await ctx.db.patch(existing._id, {
      physicalQuantity: nextQuantity,
      updatedAt: timestamp,
    });
    return existing._id;
  }

  return ctx.db.insert('branchStock', {
    clinicId,
    branchId,
    stockItemId,
    physicalQuantity: nextQuantity,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}
