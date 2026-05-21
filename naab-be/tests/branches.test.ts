import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  bootstrapClinic,
  expectRejectedWithCode,
  makeTest
} from './helpers';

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

    expect(branch).toMatchObject({
      name: 'Downtown Branch',
      code: 'DT',
      isMain: true,
      isActive: true,
      phone: null,
      email: null,
      address: null,
      city: null
    });
  });

  test('trims whitespace around name and code', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: '  Downtown  ',
      code: '  DT  '
    });

    expect(branch).toMatchObject({ name: 'Downtown', code: 'DT' });
  });

  test('rejects duplicate name within the same clinic', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Main',
      code: 'A'
    });

    await expectRejectedWithCode(
      owner.authed.mutation(api.branches.create, {
        clinicId,
        name: 'Main',
        code: 'B'
      }),
      ERROR_CODES.BRANCH_NAME_TAKEN
    );
  });

  test('rejects duplicate code within the same clinic', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Downtown',
      code: 'DT'
    });

    await expectRejectedWithCode(
      owner.authed.mutation(api.branches.create, {
        clinicId,
        name: 'Other',
        code: 'DT'
      }),
      ERROR_CODES.BRANCH_CODE_TAKEN
    );
  });

  test('rejects reusing the default MAIN code from the auto-seeded branch', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    await expectRejectedWithCode(
      owner.authed.mutation(api.branches.create, {
        clinicId,
        name: 'Another',
        code: 'MAIN'
      }),
      ERROR_CODES.BRANCH_CODE_TAKEN
    );
  });
});

describe('branches — list / get', () => {
  test('list returns only non-deleted branches in newest-first order', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const [seeded] = await owner.authed.query(api.branches.list, { clinicId });
    const extra = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: 'Uptown',
      code: 'UP',
      isMain: true
    });
    const visible = await owner.authed.query(api.branches.list, { clinicId });

    expect(visible.map((branch) => branch.id)).toEqual([extra.id, seeded!.id]);
  });

  test('get returns branch details', async () => {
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
    const ids = (
      await owner.authed.query(api.branches.listPage, {
        clinicId,
        hasInformation: true
      })
    ).data.map((branch) => branch.id);

    expect(ids).toEqual(
      expect.arrayContaining([withPhone.id, withAddress.id])
    );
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

    expect(updated).toMatchObject({
      name: 'Renamed',
      phone: null,
      address: 'New Address'
    });
  });

});
