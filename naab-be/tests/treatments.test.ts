import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectRejectedWithCode, makeTest } from './helpers';

describe('treatments', () => {
  test('create returns frontend DTO; get resolves by id', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const treatment = await owner.authed.mutation(api.treatments.create, {
      name: 'Composite Filling',
      code: 'CF-01',
      description: 'Posterior composite restoration',
      price: 175,
      color: '#22AA88',
      sortOrder: 3
    });

    expect(treatment).toMatchObject({
      id: expect.any(String),
      treatmentId: expect.any(String),
      organizationId: String(clinicId),
      name: 'Composite Filling',
      code: 'CF-01',
      description: 'Posterior composite restoration',
      price: '175',
      color: '#22AA88',
      sortOrder: 3,
      isActive: true,
      createdAt: expect.stringMatching(/T/),
      updatedAt: expect.stringMatching(/T/)
    });
    expect(
      await owner.authed.query(api.treatments.get, { treatmentId: treatment.id })
    ).toMatchObject({ id: treatment.id, organizationId: String(clinicId) });
  });

  test('listPage sorts by sortOrder; summary is newest-first and omits soft-deleted', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    await owner.authed.mutation(api.treatments.create, {
      name: 'Extraction',
      code: 'EXT',
      price: 120,
      color: '#D97706',
      sortOrder: 2
    });
    await owner.authed.mutation(api.treatments.create, {
      name: 'Cleaning',
      code: 'CLN',
      price: 80,
      color: '#0EA5E9',
      sortOrder: 1,
      isActive: false
    });
    const removed = await owner.authed.mutation(api.treatments.create, {
      name: 'Whitening',
      code: 'WHT',
      price: 220,
      color: '#A855F7',
      sortOrder: 5
    });

    const now = Date.now();
    await t.run((ctx) =>
      ctx.db.patch(removed.id, { deletedAt: now, updatedAt: now, isActive: false })
    );

    const names = (rows: { name: string }[]) => rows.map((row) => row.name);
    const [page, summary] = await Promise.all([
      owner.authed.query(api.treatments.listPage, {
        sortBy: 'sortOrder',
        sortOrder: 'asc'
      }),
      owner.authed.query(api.treatments.summary, {})
    ]);

    expect(names(page.data)).toEqual(['Cleaning', 'Extraction']);
    expect(names(summary.data)).toEqual(['Cleaning', 'Extraction']);
    expect(summary.data[0]).toMatchObject({
      isActive: false,
      createdAt: expect.stringMatching(/T/),
      updatedAt: expect.stringMatching(/T/)
    });
    expect(summary.data.some((row) => row.id === removed.id)).toBe(false);
  });

  test('rejects duplicate name and code in the same clinic', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);
    const base = { price: 300, color: '#DC2626' };

    await owner.authed.mutation(api.treatments.create, {
      ...base,
      name: 'Root Canal',
      code: 'RCT'
    });
    await expectRejectedWithCode(
      owner.authed.mutation(api.treatments.create, {
        ...base,
        name: 'Root Canal',
        code: 'RCT-2',
        price: 310
      }),
      ERROR_CODES.TREATMENT_NAME_TAKEN
    );
    await expectRejectedWithCode(
      owner.authed.mutation(api.treatments.create, {
        ...base,
        name: 'Root Canal Retreatment',
        code: 'RCT',
        price: 320
      }),
      ERROR_CODES.TREATMENT_CODE_TAKEN
    );
  });
});
