import { describe, expect, test } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectRejectedWithCode, makeTest } from './helpers';

const migrations = internal['internal/migrations'];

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
      scope: 'tooth',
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

    const manualNames = ['Cleaning', 'Extraction'];
    const manualPage = page.data.filter((row) => manualNames.includes(row.name));
    const manualSummary = summary.data.filter((row) =>
      manualNames.includes(row.name)
    );

    expect(names(manualPage)).toEqual(['Cleaning', 'Extraction']);
    expect(names(manualSummary)).toEqual(['Cleaning', 'Extraction']);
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

  test('create persists catalog scope; summary includes scope on every row', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const jawTreatment = await owner.authed.mutation(api.treatments.create, {
      name: 'Upper Denture',
      code: 'UD-01',
      price: 2500,
      color: '#334155',
      scope: 'jaw'
    });

    expect(jawTreatment).toMatchObject({
      name: 'Upper Denture',
      scope: 'jaw'
    });

    const summary = await owner.authed.query(api.treatments.summary, {});
    expect(
      summary.data.every(
        (row) =>
          row.scope === 'tooth' ||
          row.scope === 'jaw' ||
          row.scope === 'full_mouth'
      )
    ).toBe(true);
    expect(summary.data.find((row) => row.id === jawTreatment.id)).toMatchObject({
      scope: 'jaw'
    });
  });

  test('listPage filters and sorts by scope', async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    await owner.authed.mutation(api.treatments.create, {
      name: 'Tooth Treatment',
      price: 100,
      color: '#111111',
      scope: 'tooth'
    });
    const jawTreatment = await owner.authed.mutation(api.treatments.create, {
      name: 'Jaw Treatment',
      price: 200,
      color: '#222222',
      scope: 'jaw'
    });
    await owner.authed.mutation(api.treatments.create, {
      name: 'Full Mouth Treatment',
      price: 300,
      color: '#333333',
      scope: 'full_mouth'
    });

    const scopeFilter = JSON.stringify({
      kind: 'group',
      op: 'and',
      children: [
        { kind: 'rule', field: 'scope', operator: 'eq', value: 'jaw' }
      ]
    });

    const filtered = await owner.authed.query(api.treatments.listPage, {
      filter: scopeFilter
    });

    expect(filtered.data).toEqual([
      expect.objectContaining({ id: jawTreatment.id, scope: 'jaw' })
    ]);

    const sorted = await owner.authed.query(api.treatments.listPage, {
      sortBy: 'scope',
      sortOrder: 'asc'
    });

    const sortedScopes = sorted.data.map((row) => row.scope);
    expect(sortedScopes.every((scope, index, scopes) => {
      if (index === 0) {
        return true;
      }

      const previousScope = scopes[index - 1] ?? '';
      const currentScope = scope ?? '';
      return previousScope.localeCompare(currentScope) <= 0;
    })).toBe(true);
    expect(sortedScopes.filter((scope) => scope === 'full_mouth').length).toBeGreaterThan(
      0
    );
    expect(sortedScopes.filter((scope) => scope === 'jaw').length).toBeGreaterThan(0);
    expect(sortedScopes.filter((scope) => scope === 'tooth').length).toBeGreaterThan(0);
  });

  test('update allows scope changes when treatment is used in a visit without rewriting placements', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const setup = await t.run(async (ctx) => {
      const member = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique();
      if (!member) {
        throw new Error('owner member missing');
      }

      const dentistId = await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#aabbcc',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const branchId = await ctx.db.insert('branches', {
        clinicId,
        name: 'Main Branch',
        code: 'MAIN',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const patientId = await ctx.db.insert('patients', {
        clinicId,
        fullName: 'Scope Patient',
        isChild: false,
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const treatmentId = await ctx.db.insert('treatments', {
        clinicId,
        name: 'Scope Test Treatment',
        price: 100,
        color: '#888888',
        scope: 'tooth',
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const visitId = await ctx.db.insert('visits', {
        clinicId,
        patientId,
        dentistId,
        branchId,
        status: 'scheduled',
        totalPrice: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      return { dentistId, branchId, patientId, treatmentId, visitId };
    });

    await owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId,
      visitId: setup.visitId,
      treatmentId: setup.treatmentId,
      toothNumber: 11
    });

    const updated = await owner.authed.mutation(api.treatments.update, {
      treatmentId: setup.treatmentId,
      scope: 'jaw'
    });
    expect(updated.scope).toBe('jaw');

    const visit = await owner.authed.query(api.visits.getDetailed, {
      clinicId,
      visitId: setup.visitId
    });
    expect(visit.toothTreatments).toHaveLength(1);
    expect(visit.toothTreatments[0]?.scope).toBe('tooth');
    expect(visit.toothTreatments[0]?.toothNumbers).toEqual([11]);

    const jawPlacement = await owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId,
      visitId: setup.visitId,
      treatmentId: setup.treatmentId,
      toothNumber: 11
    });
    expect(
      jawPlacement.visit.toothTreatments.some((line) => line.scope === 'jaw')
    ).toBe(true);
  });

  test('backfillVisitToothTreatmentScope populates toothNumbers and scope', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const rowId = await t.run(async (ctx) => {
      const member = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique();
      if (!member) {
        throw new Error('owner member missing');
      }

      const dentistId = await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#aabbcc',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const branchId = await ctx.db.insert('branches', {
        clinicId,
        name: 'Main Branch',
        code: 'MAIN',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const patientId = await ctx.db.insert('patients', {
        clinicId,
        fullName: 'Backfill Patient',
        isChild: false,
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const treatmentId = await ctx.db.insert('treatments', {
        clinicId,
        name: 'Backfill Treatment',
        price: 100,
        color: '#888888',
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const visitId = await ctx.db.insert('visits', {
        clinicId,
        patientId,
        dentistId,
        branchId,
        status: 'scheduled',
        totalPrice: 100,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      return ctx.db.insert('visitToothTreatments', {
        clinicId,
        visitId,
        treatmentId,
        toothNumber: 14,
        catalogPrice: 100,
        effectivePrice: 100,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    const firstRun = await t.mutation(migrations.backfillVisitToothTreatmentScope, {});
    expect(firstRun.updated).toBeGreaterThanOrEqual(1);

    const row = await t.run((ctx) => ctx.db.get(rowId));
    expect(row).toMatchObject({
      toothNumber: 14,
      toothNumbers: [14],
      scope: 'tooth'
    });

    const secondRun = await t.mutation(migrations.backfillVisitToothTreatmentScope, {});
    expect(secondRun.updated).toBe(0);
  });
});
