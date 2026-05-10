import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { now } from '../clinical/common';
import { requireBranch, requireStockItem } from '../clinical/records';

type ReadCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;

export async function getBranchStock(
  ctx: ReadCtx,
  branchId: Id<'branches'>,
  stockItemId: Id<'stockItems'>
) {
  return await ctx.db
    .query('branchStock')
    .withIndex('by_branch_and_stock_item', (q) =>
      q.eq('branchId', branchId).eq('stockItemId', stockItemId)
    )
    .unique();
}

export async function requireSufficientStock(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  branchId: Id<'branches'>,
  stockItemId: Id<'stockItems'>,
  quantity: number
): Promise<void> {
  await Promise.all([
    requireBranch(ctx, clinicId, branchId),
    requireStockItem(ctx, clinicId, stockItemId)
  ]);

  const stock = await getBranchStock(ctx, branchId, stockItemId);
  if (!stock || stock.physicalQuantity < quantity) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_STOCK);
  }
}

export async function adjustBranchStock(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  branchId: Id<'branches'>,
  stockItemId: Id<'stockItems'>,
  delta: number
) {
  await Promise.all([
    requireBranch(ctx, clinicId, branchId),
    requireStockItem(ctx, clinicId, stockItemId)
  ]);

  const existing = await getBranchStock(ctx, branchId, stockItemId);
  const currentQuantity = existing?.physicalQuantity ?? 0;
  const nextQuantity = currentQuantity + delta;
  if (nextQuantity < 0) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_STOCK);
  }

  const timestamp = now();
  if (existing) {
    await ctx.db.patch(existing._id, {
      physicalQuantity: nextQuantity,
      updatedAt: timestamp
    });
    return existing._id;
  }

  return await ctx.db.insert('branchStock', {
    clinicId,
    branchId,
    stockItemId,
    physicalQuantity: nextQuantity,
    createdAt: timestamp,
    updatedAt: timestamp
  });
}
