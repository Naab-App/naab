import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS, SYSTEM_ROLES } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  insertSystemRole,
  makeTest
} from './helpers';

interface StockFixture {
  t: ReturnType<typeof makeTest>;
  clinicId: Id<'clinics'>;
  branchId: Id<'branches'>;
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
  stockItemId: Id<'stockItems'>;
}

async function setupStock(): Promise<StockFixture> {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);

  const branchId = await t.run(async (ctx) =>
    ctx.db.insert('branches', {
      clinicId,
      name: 'Main',
      code: 'MAIN',
      isMain: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    })
  );
  const { stockItemId } = await owner.authed.mutation(api.stockItems.create, {
    clinicId,
    name: 'Mask',
    unit: 'box',
    assetValue: 100
  });

  return { t, clinicId, branchId, owner, stockItemId };
}

describe('stockItems — restock', () => {
  test('restock initializes branchStock when none exists yet', async () => {
    const fx = await setupStock();

    await fx.owner.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 25
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(25);
  });

  test('restock with a positive delta accumulates onto the existing row', async () => {
    const fx = await setupStock();
    await fx.owner.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 10
    });
    await fx.owner.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 5
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(15);
  });

  test('bulk restock can apply the same increase to every active branch', async () => {
    const fx = await setupStock();
    await fx.t.run(async (ctx) => {
      await ctx.db.insert('branches', {
        clinicId: fx.clinicId,
        name: 'West',
        code: 'WEST',
        isMain: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });
    const branches = await fx.t.run(async (ctx) => {
      const rows = await ctx.db
        .query('branches')
        .withIndex('by_clinic', (q) => q.eq('clinicId', fx.clinicId))
        .collect();

      return rows.filter((branch) => branch.deletedAt === undefined);
    });

    const result = await fx.owner.authed.mutation(
      api.stockItems.bulkRestockForActiveClinic,
      {
        allBranches: true,
        items: [{ stockItemId: fx.stockItemId, quantity: 2 }],
        notes: 'Monthly refill',
        recordExpense: true
      }
    );

    const stockRows = await fx.t.run(async (ctx) =>
      Promise.all(
        branches.map((branch) =>
          ctx.db
            .query('branchStock')
            .withIndex('by_branch_and_stock_item', (q) =>
              q.eq('branchId', branch._id).eq('stockItemId', fx.stockItemId)
            )
            .unique()
        )
      )
    );
    expect(result.allBranches).toBe(true);
    expect(result.updatedCount).toBe(branches.length);
    expect(stockRows.map((row) => row?.physicalQuantity)).toEqual(
      branches.map(() => 2)
    );
    expect(result.branchStocks).toHaveLength(branches.length);
    expect(result.branchStocks.map((row) => row.quantity)).toEqual(
      branches.map(() => 2)
    );
    expect(new Set(result.branchStocks.map((row) => row.id))).toEqual(
      new Set(stockRows.map((row) => row!._id))
    );

    expect(result.expenseId).toBeDefined();
    const expenseId = result.expenseId!;
    const expenseSnapshot = await fx.t.run(async (ctx) => {
      const expense = await ctx.db.get(expenseId);
      const expenseItems = await ctx.db
        .query('expenseItems')
        .withIndex('by_expense', (q) => q.eq('expenseId', expenseId))
        .collect();

      return { expense, expenseItems };
    });
    const branchNames = branches.map((branch) => branch.name).sort();
    expect(expenseSnapshot.expense?.allBranches).toBe(true);
    expect(expenseSnapshot.expense?.branchId).toBeUndefined();
    expect(
      expenseSnapshot.expense?.branchSnapshot
        ?.map((branch) => branch.name)
        .sort()
    ).toEqual(branchNames);
    expect(expenseSnapshot.expense?.totalAmount).toBe(
      100 * 2 * branches.length
    );
    expect(expenseSnapshot.expense?.notes).toContain('Monthly refill');
    expect(expenseSnapshot.expense?.notes).toContain('(all branches)');
    expect(expenseSnapshot.expenseItems[0]?.quantity).toBe(2 * branches.length);
    expect(expenseSnapshot.expenseItems[0]?.totalCost).toBe(
      100 * 2 * branches.length
    );

    const expenses = await fx.owner.authed.query(
      api.clinicOverview.listFinancialExpenses,
      {
        clinicId: fx.clinicId,
        limit: 10
      }
    );
    const listedExpense = expenses.data.find((row) => row.id === expenseId);
    expect(listedExpense?.isAllBranches).toBe(true);
    expect([...new Set(listedExpense?.branchNames ?? [])].sort()).toEqual(
      branchNames
    );

    await fx.owner.authed.mutation(api.expenses.remove, {
      clinicId: fx.clinicId,
      expenseId
    });
    const stockRowsAfterRemove = await fx.t.run(async (ctx) =>
      Promise.all(
        branches.map((branch) =>
          ctx.db
            .query('branchStock')
            .withIndex('by_branch_and_stock_item', (q) =>
              q.eq('branchId', branch._id).eq('stockItemId', fx.stockItemId)
            )
            .unique()
        )
      )
    );
    expect(stockRowsAfterRemove.map((row) => row?.physicalQuantity)).toEqual(
      branches.map(() => 0)
    );
  });

  test('negative restock deltas are accepted as long as stock stays non-negative', async () => {
    const fx = await setupStock();
    await fx.owner.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 10
    });
    await fx.owner.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: -7
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(3);
  });

  test('negative restock deltas that would dip below zero are rejected with INSUFFICIENT_STOCK', async () => {
    const fx = await setupStock();
    await fx.owner.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 5
    });

    try {
      await fx.owner.authed.mutation(api.stockItems.restock, {
        clinicId: fx.clinicId,
        branchId: fx.branchId,
        stockItemId: fx.stockItemId,
        quantity: -10
      });
      throw new Error('expected negative restock to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_STOCK);
    }
  });

  test('restock with a stockItem from a different clinic rejects with STOCK_ITEM_NOT_FOUND', async () => {
    const fx = await setupStock();
    const t2 = makeTest();
    const other = await bootstrapClinic(t2);
    const otherStockId = await t2.run(async (ctx) =>
      ctx.db.insert('stockItems', {
        clinicId: other.clinicId,
        name: 'Foreign',
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );

    try {
      await fx.owner.authed.mutation(api.stockItems.restock, {
        clinicId: fx.clinicId,
        branchId: fx.branchId,
        stockItemId: otherStockId,
        quantity: 5
      });
      throw new Error('expected cross-clinic stock item to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.STOCK_ITEM_NOT_FOUND);
    }
  });

  test('stock update permission alone allows restock', async () => {
    const fx = await setupStock();
    const staffUser = await createAuthedUser(fx.t, {
      email: 'stock-refill-member@example.com',
      name: 'Stock Refill Member'
    });
    const noStockRoleId = await insertSystemRole(fx.t, 'No Stock Uploads');

    const memberId = await fx.t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: staffUser.userId,
        clinicId: fx.clinicId,
        roleId: noStockRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId,
      permissionName: PERMISSIONS.STOCK_CREATE,
      effect: 'revoke'
    });
    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId,
      permissionName: PERMISSIONS.STOCK_UPDATE,
      effect: 'revoke'
    });

    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId,
      permissionName: PERMISSIONS.STOCK_UPDATE,
      effect: 'grant'
    });

    await staffUser.authed.mutation(api.stockItems.restock, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 5
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(5);
  });

  test('stock update permission allows editing branch stock quantities from the active clinic form', async () => {
    const fx = await setupStock();
    const staffUser = await createAuthedUser(fx.t, {
      email: 'stock-branch-edit-member@example.com',
      name: 'Stock Branch Edit Member'
    });
    const noStockRoleId = await insertSystemRole(fx.t, 'No Stock Uploads');

    const memberId = await fx.t.run(async (ctx) => {
      await ctx.db.patch(staffUser.userId, { activeClinicId: fx.clinicId });

      return await ctx.db.insert('clinicMembers', {
        userId: staffUser.userId,
        clinicId: fx.clinicId,
        roleId: noStockRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId,
      permissionName: PERMISSIONS.STOCK_UPDATE,
      effect: 'grant'
    });

    await staffUser.authed.mutation(api.stockItems.addBranchStockForActiveClinic, {
      branchId: fx.branchId,
      stockItemId: fx.stockItemId,
      quantity: 7
    });

    await staffUser.authed.mutation(
      api.stockItems.updateBranchStockForActiveClinic,
      {
        branchId: fx.branchId,
        stockItemId: fx.stockItemId,
        quantity: 9
      }
    );

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(9);
  });

  test('stock image upload accepts create and update permissions independently', async () => {
    const fx = await setupStock();
    const staffUser = await createAuthedUser(fx.t, {
      email: 'stock-upload-member@example.com',
      name: 'Stock Upload Member'
    });
    const noStockRoleId = await insertSystemRole(fx.t, 'No Stock Uploads');

    const memberId = await fx.t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: staffUser.userId,
        clinicId: fx.clinicId,
        roleId: noStockRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId,
      permissionName: PERMISSIONS.STOCK_CREATE,
      effect: 'grant'
    });

    const createUpload = await staffUser.authed.action(
      api.stockItems.generateUploadUrl,
      {
        clinicId: fx.clinicId,
        contentType: 'image/webp'
      }
    );
    expect(createUpload.uploadUrl).toBeTypeOf('string');

    const updateStaffUser = await createAuthedUser(fx.t, {
      email: 'stock-upload-update-member@example.com',
      name: 'Stock Upload Update Member'
    });
    const updateMemberId = await fx.t.run(async (ctx) => {
      return await ctx.db.insert('clinicMembers', {
        userId: updateStaffUser.userId,
        clinicId: fx.clinicId,
        roleId: noStockRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
    });

    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId: updateMemberId,
      permissionName: PERMISSIONS.STOCK_CREATE,
      effect: 'revoke'
    });

    await fx.owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId: fx.clinicId,
      memberId: updateMemberId,
      permissionName: PERMISSIONS.STOCK_UPDATE,
      effect: 'grant'
    });

    const updateUpload = await updateStaffUser.authed.action(
      api.stockItems.generateUploadUrl,
      {
        clinicId: fx.clinicId,
        contentType: 'image/webp'
      }
    );
    expect(updateUpload.uploadUrl).toBeTypeOf('string');
  });

  test('getBranchStock rejects a branch from a different clinic', async () => {
    const fx = await setupStock();
    const otherUser = await fx.t.run(async (ctx) => {
      return await ctx.db.insert('users', {
        email: 'foreign-owner@example.com',
        name: 'Foreign Owner',
        emailVerificationTime: Date.now()
      });
    });
    const otherAuthed = fx.t.withIdentity({
      subject: otherUser,
      tokenIdentifier: `token|${otherUser}`
    });
    const { clinicId: otherClinicId } = await otherAuthed.mutation(api.clinics.create, {
      name: 'Foreign Clinic',
      slug: 'foreign-clinic'
    });
    const foreign = await fx.t.run(async (ctx) => {
      const branchId = await ctx.db.insert('branches', {
        clinicId: otherClinicId,
        name: 'Foreign Branch',
        code: 'FOR',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const stockItemId = await ctx.db.insert('stockItems', {
        clinicId: otherClinicId,
        name: 'Foreign Stock',
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      await ctx.db.insert('branchStock', {
        clinicId: otherClinicId,
        branchId,
        stockItemId,
        physicalQuantity: 12,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      return { branchId, stockItemId };
    });

    try {
      await fx.owner.authed.query(api.stockItems.getBranchStock, {
        clinicId: fx.clinicId,
        branchId: foreign.branchId
      });
      throw new Error('expected cross-clinic branch stock lookup to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_NOT_FOUND);
    }
  });
});

describe('expenses — stock_purchase increases branch stock and remove undoes it', () => {
  test('creating a stock_purchase expense bumps the branch stock by the line quantity', async () => {
    const fx = await setupStock();

    await fx.owner.authed.mutation(api.expenses.create, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      category: 'stock_purchase',
      title: 'Box of masks',
      items: [
        {
          stockItemId: fx.stockItemId,
          quantity: 50,
          unitCost: 1,
          totalCost: 50
        }
      ]
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(50);
  });

  test('removing a stock_purchase expense decrements the branch stock', async () => {
    const fx = await setupStock();
    const created = await fx.owner.authed.mutation(api.expenses.create, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      category: 'stock_purchase',
      title: 'Box of masks',
      items: [
        {
          stockItemId: fx.stockItemId,
          quantity: 30,
          unitCost: 2,
          totalCost: 60
        }
      ]
    });

    await fx.owner.authed.mutation(api.expenses.remove, {
      clinicId: fx.clinicId,
      expenseId: created.id
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock?.physicalQuantity).toBe(0);
  });

  test('non stock_purchase expenses do not touch branch stock', async () => {
    const fx = await setupStock();

    await fx.owner.authed.mutation(api.expenses.create, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      category: 'other',
      title: 'Office rent',
      items: [
        {
          description: 'April rent',
          totalCost: 1000
        }
      ]
    });

    const stock = await fx.t.run(async (ctx) =>
      ctx.db
        .query('branchStock')
        .withIndex('by_branch_and_stock_item', (q) =>
          q.eq('branchId', fx.branchId).eq('stockItemId', fx.stockItemId)
        )
        .unique()
    );
    expect(stock).toBeNull();
  });

  test('expense totalAmount equals the sum of its line items', async () => {
    const fx = await setupStock();

    const created = await fx.owner.authed.mutation(api.expenses.create, {
      clinicId: fx.clinicId,
      branchId: fx.branchId,
      category: 'other',
      title: 'Mixed',
      items: [
        { description: 'Line A', totalCost: 12 },
        { description: 'Line B', totalCost: 30.5 }
      ]
    });

    const expense = await fx.t.run(async (ctx) => await ctx.db.get(created.id));
    expect(expense?.totalAmount).toBeCloseTo(42.5);
  });
});
