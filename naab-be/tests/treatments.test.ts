import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectAppErrorCode, makeTest } from './helpers';

describe('treatments - create / get', () => {
  test('creates a treatment using the active clinic fallback and returns the frontend DTO shape', async () => {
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

    expect(treatment.id).toBeTruthy();
    expect(treatment.treatmentId).toBeTruthy();
    expect(treatment.organizationId).toBe(String(clinicId));
    expect(treatment.name).toBe('Composite Filling');
    expect(treatment.code).toBe('CF-01');
    expect(treatment.description).toBe('Posterior composite restoration');
    expect(treatment.price).toBe('175');
    expect(treatment.color).toBe('#22AA88');
    expect(treatment.sortOrder).toBe(3);
    expect(treatment.isActive).toBe(true);
    expect(treatment.createdAt).toMatch(/T/);
    expect(treatment.updatedAt).toMatch(/T/);

    const fetched = await owner.authed.query(api.treatments.get, {
      treatmentId: treatment.id
    });

    expect(fetched.id).toBe(treatment.id);
    expect(fetched.organizationId).toBe(String(clinicId));
  });
});

describe('treatments - list / summary', () => {
  test('listPage respects sort params; summary lists newest-created first (excluding soft-deleted)', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const later = await owner.authed.mutation(api.treatments.create, {
      name: 'Extraction',
      code: 'EXT',
      price: 120,
      color: '#D97706',
      sortOrder: 2
    });
    const first = await owner.authed.mutation(api.treatments.create, {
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

    await t.run(async (ctx) => {
      await ctx.db.patch(removed.id, {
        deletedAt: Date.now(),
        updatedAt: Date.now(),
        isActive: false
      });
    });

    const page = await owner.authed.query(api.treatments.listPage, {
      sortBy: 'sortOrder',
      sortOrder: 'asc'
    });
    const summary = await owner.authed.query(api.treatments.summary, {});

    expect(page.data.map((item) => item.name)).toEqual([
      'Cleaning',
      'Extraction'
    ]);
    expect(summary.data.map((item) => item.name)).toEqual([
      'Cleaning',
      'Extraction'
    ]);
    expect(summary.data[0]?.isActive).toBe(false);
    expect(summary.data[0]?.createdAt).toMatch(/T/);
    expect(summary.data[0]?.updatedAt).toMatch(/T/);
    expect(summary.data.find((item) => item.id === removed.id)).toBeUndefined();
  });
});

describe('treatments - validation', () => {
  test('rejects duplicate names and codes within the same clinic', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    await owner.authed.mutation(api.treatments.create, {
      name: 'Root Canal',
      code: 'RCT',
      price: 300,
      color: '#DC2626'
    });

    try {
      await owner.authed.mutation(api.treatments.create, {
        name: 'Root Canal',
        code: 'RCT-2',
        price: 310,
        color: '#DC2626'
      });
      throw new Error('expected duplicate treatment name to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.TREATMENT_NAME_TAKEN);
    }

    try {
      await owner.authed.mutation(api.treatments.create, {
        name: 'Root Canal Retreatment',
        code: 'RCT',
        price: 320,
        color: '#DC2626'
      });
      throw new Error('expected duplicate treatment code to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.TREATMENT_CODE_TAKEN);
    }
  });
});
