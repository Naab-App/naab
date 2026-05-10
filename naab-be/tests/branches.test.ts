import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectAppErrorCode, makeTest } from './helpers';

describe('branches — create', () => {
  test('creates a branch with the minimum required fields', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Downtown Branch',
      code: 'DT',
      isMain: true
    });

    expect(branch.name).toBe('Downtown Branch');
    expect(branch.code).toBe('DT');
    expect(branch.isMain).toBe(true);
    expect(branch.isActive).toBe(true);
    expect(branch.phone).toBeNull();
    expect(branch.email).toBeNull();
    expect(branch.address).toBeNull();
    expect(branch.city).toBeNull();
  });

  test('trims whitespace around name and code', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: '  Downtown  ',
      code: '  DT  '
    });

    expect(branch.name).toBe('Downtown');
    expect(branch.code).toBe('DT');
  });

  test('rejects duplicate name within the same clinic', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Main',
      code: 'A'
    });

    try {
      await owner.authed.mutation(api.branches.create, {
        clinicId,
        name: 'Main',
        code: 'B'
      });
      throw new Error('expected duplicate name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_NAME_TAKEN);
    }
  });

  test('rejects duplicate code within the same clinic', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Downtown',
      code: 'DT'
    });

    try {
      await owner.authed.mutation(api.branches.create, {
        clinicId,
        name: 'Other',
        code: 'DT'
      });
      throw new Error('expected duplicate code to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_CODE_TAKEN);
    }
  });

  test('rejects reusing the default MAIN code from the auto-seeded branch', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    try {
      await owner.authed.mutation(api.branches.create, {
        clinicId,
        name: 'Another',
        code: 'MAIN'
      });
      throw new Error('expected default branch code to be taken');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_CODE_TAKEN);
    }
  });

  test('allows reusing a name that was soft-deleted', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Keeper',
      code: 'KEEP',
      isMain: true
    });
    const toArchive = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'To Remove',
      code: 'RM',
      isMain: true
    });

    await owner.authed.mutation(api.branches.remove, {
      clinicId,
      branchId: toArchive.id
    });

    const recreated = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'To Remove',
      code: 'RM'
    });

    expect(recreated.name).toBe('To Remove');
  });
});

describe('branches — list / get', () => {
  test('list returns only non-deleted branches in newest-first order', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const seededBranches = await owner.authed.query(api.branches.list, {
      clinicId
    });
    expect(seededBranches).toHaveLength(1);
    const seeded = seededBranches[0]!;

    const extra = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Uptown',
      code: 'UP',
      isMain: true
    });
    const second = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Second',
      code: 'SEC',
      isMain: true
    });
    await owner.authed.mutation(api.branches.remove, {
      clinicId,
      branchId: second.id
    });

    const visible = await owner.authed.query(api.branches.list, { clinicId });
    expect(visible.map((branch) => branch.id)).toEqual([extra.id, seeded.id]);

    const all = await owner.authed.query(api.branches.list, {
      clinicId,
      includeInactive: true
    });
    expect(all.find((branch) => branch.id === second.id)?.isActive).toBe(false);
  });

  test('get returns branch details and rejects soft-deleted ids', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Keeper',
      code: 'KEEP',
      isMain: true
    });
    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Downtown',
      code: 'DT',
      isMain: true
    });

    const fetched = await owner.authed.query(api.branches.get, {
      clinicId,
      branchId: branch.id
    });
    expect(fetched.name).toBe('Downtown');

    await owner.authed.mutation(api.branches.remove, {
      clinicId,
      branchId: branch.id
    });

    try {
      await owner.authed.query(api.branches.get, {
        clinicId,
        branchId: branch.id
      });
      throw new Error('expected get to reject soft-deleted branch');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_NOT_FOUND);
    }
  });

  test('listPage filters branches that have phone or address information', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const noInfo = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'No Info',
      code: 'NOINFO'
    });
    const withPhone = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Phone Info',
      code: 'PHONE',
      phone: '+970591234567'
    });
    const withAddress = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Address Info',
      code: 'ADDR',
      address: 'Main Street'
    });

    const filtered = await owner.authed.query(api.branches.listPage, {
      clinicId,
      includeInactive: true,
      hasInformation: true
    });
    const ids = filtered.data.map((branch) => branch.id);

    expect(ids).toContain(withPhone.id);
    expect(ids).toContain(withAddress.id);
    expect(ids).not.toContain(noInfo.id);
  });
});

describe('branches — update', () => {
  test('updates mutable fields and clears nullable ones', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Original',
      code: 'O1',
      phone: '+970591234567',
      address: 'Old Address'
    });

    const updated = await owner.authed.mutation(api.branches.update, {
      clinicId,
      branchId: branch.id,
      name: 'Renamed',
      phone: null,
      address: 'New Address'
    });

    expect(updated.name).toBe('Renamed');
    expect(updated.phone).toBeNull();
    expect(updated.address).toBe('New Address');
  });

  test('archiving via isActive=false cancels future scheduled visits', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Keeper',
      code: 'KEEP',
      isMain: true
    });
    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Branch With Visits',
      code: 'BWV',
      isMain: true
    });

    const futureTimestamp = Date.now() + 3 * 24 * 60 * 60 * 1000;
    const visitId = await t.run(async (ctx) => {
      const branchRow = await ctx.db
        .query('branches')
        .withIndex('by_public_id', (q) => q.eq('publicId', branch.id))
        .unique();
      if (!branchRow) {
        throw new Error('branch row missing');
      }
      const patientId = await ctx.db.insert('patients', {
        clinicId,
        fullName: 'A B',
        linkCode: `TEST-${Math.random().toString(36).slice(2, 10)}`,
        linkToken: `token-${Math.random().toString(36).slice(2)}`,
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const memberId = await ctx.db.insert('clinicMembers', {
        userId: owner.userId,
        clinicId,
        roleId: (
          (await ctx.db
            .query('roles')
            .withIndex('by_clinic', (q) => q.eq('clinicId', null))
            .first()) ?? { _id: 'roles|missing' as never }
        )._id,
        status: 'active',
        joinedAt: Date.now()
      });
      const dentistId = await ctx.db.insert('dentists', {
        memberId,
        color: '#000000',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      return await ctx.db.insert('visits', {
        clinicId,
        patientId,
        dentistId,
        branchId: branchRow._id,
        status: 'scheduled',
        scheduledAt: futureTimestamp,
        totalPrice: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    await owner.authed.mutation(api.branches.update, {
      clinicId,
      branchId: branch.id,
      isActive: false
    });

    const snapshot = await t.run(async (ctx) => ({
      branch: await ctx.db
        .query('branches')
        .withIndex('by_public_id', (q) => q.eq('publicId', branch.id))
        .unique(),
      visit: await ctx.db.get(visitId)
    }));
    expect(snapshot.branch?.deletedAt).toBeDefined();
    expect(snapshot.visit?.status).toBe('cancelled');
  });

  test('refuses to archive the last remaining branch (seeded default)', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const [seeded] = await owner.authed.query(api.branches.list, { clinicId });
    expect(seeded).toBeDefined();

    try {
      await owner.authed.mutation(api.branches.remove, {
        clinicId,
        branchId: seeded!.id
      });
      throw new Error('expected last-branch guard to reject');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_DELETE_LAST_ONLY);
    }
  });

  test('refuses to archive the last active main branch when non-mains exist', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const [seededMain] = await owner.authed.query(api.branches.list, {
      clinicId
    });
    expect(seededMain?.isMain).toBe(true);

    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Satellite',
      code: 'SAT',
      isMain: false
    });

    try {
      await owner.authed.mutation(api.branches.remove, {
        clinicId,
        branchId: seededMain!.id
      });
      throw new Error('expected main-only guard to reject');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BRANCH_DELETE_MAIN_ONLY);
    }
  });
});
