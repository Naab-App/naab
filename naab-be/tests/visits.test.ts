import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS } from '../convex/lib/rbac/constants';
import {
  ADULT_TOOTH_NUMBERS,
  getJawForTooth,
  getJawTeeth
} from '@naab/shared/clinical';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';
import { getBranchPublicId } from '../convex/model/branches';

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

interface ClinicalFixture {
  t: T;
  clinicId: Id<'clinics'>;
  branchId: Id<'branches'>;
  ownerDentistId: Id<'dentists'>;
  patientId: Id<'patients'>;
  treatmentId: Id<'treatments'>;
  owner: Owner;
}

const LIST_NOW = Date.UTC(2026, 0, 15, 10, 0, 0, 0);
const HALF_HOUR_MS = 30 * 60 * 1000;

async function buildClinical(treatmentPrice = 100): Promise<ClinicalFixture> {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  const setup = await t.run(async (ctx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) throw new Error('owner member missing');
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
    return { dentistId, branchId };
  });
  const { id: patientId } = await owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName: 'Pat Ient'
  });
  const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
    clinicId,
    name: 'Cleaning',
    price: treatmentPrice
  });

  return {
    t,
    clinicId,
    branchId: setup.branchId,
    ownerDentistId: setup.dentistId,
    patientId,
    treatmentId,
    owner
  };
}

async function createVisit(fx: ClinicalFixture) {
  return fx.owner.authed.mutation(api.visits.create, {
    clinicId: fx.clinicId,
    patientId: fx.patientId,
    dentistId: fx.ownerDentistId,
    branchId: fx.branchId
  });
}

async function createScopedTreatment(
  fx: ClinicalFixture,
  options: {
    name: string;
    price: number;
    scope: 'tooth' | 'jaw' | 'full_mouth';
  }
) {
  return fx.owner.authed.mutation(api.treatments.create, {
    clinicId: fx.clinicId,
    name: options.name,
    price: options.price,
    scope: options.scope
  });
}

async function findSeededTreatment(
  fx: ClinicalFixture,
  name: string
): Promise<Id<'treatments'>> {
  const treatment = await fx.t.run(async (ctx) => {
    const rows = await ctx.db
      .query('treatments')
      .withIndex('by_clinic', (q) => q.eq('clinicId', fx.clinicId))
      .collect();

    return rows.find(
      (row) => row.name === name && row.deletedAt === undefined
    );
  });

  if (!treatment) {
    throw new Error(`Missing seeded treatment "${name}"`);
  }

  return treatment._id;
}

async function insertScheduledVisit(
  fx: ClinicalFixture,
  title: string,
  scheduledAt: number,
  timestamp = LIST_NOW
) {
  return fx.t.run((ctx) =>
    ctx.db.insert('visits', {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId,
      title,
      status: 'scheduled',
      scheduledAt,
      endTime: scheduledAt + HALF_HOUR_MS,
      totalPrice: 0,
      createdAt: timestamp,
      updatedAt: timestamp
    })
  );
}

async function insertClinicDentist(
  fx: ClinicalFixture,
  user: Awaited<ReturnType<typeof createAuthedUser>>,
  color: string,
  commissionRate = 0
) {
  const roleId = await getSystemRoleId(fx.t, 'dentist');
  return fx.t.run(async (ctx) => {
    const memberId = await ctx.db.insert('clinicMembers', {
      userId: user.userId,
      clinicId: fx.clinicId,
      roleId,
      status: 'active',
      joinedAt: Date.now()
    });
    return ctx.db.insert('dentists', {
      memberId,
      color,
      commissionRate,
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
  });
}

describe('visits — create', () => {
  test('owner can create a visit by explicitly assigning a dentist', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const visit = await fx.t.run(async (ctx) => await ctx.db.get(visitId));

    expect(visit).toMatchObject({
      status: 'scheduled',
      totalPrice: 0,
      dentistId: fx.ownerDentistId
    });
  });

  test('rejects a visit when the patient lives in another clinic', async () => {
    const fx = await buildClinical();
    const t2 = makeTest();
    const other = await bootstrapClinic(t2);
    const otherPatientId = await t2.run((ctx) =>
      ctx.db.insert('patients', {
        clinicId: other.clinicId,
        fullName: 'Foreign Patient',
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.create, {
        clinicId: fx.clinicId,
        patientId: otherPatientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('rejects a treatmentPlanId whose dentist disagrees with the visit dentist', async () => {
    const fx = await buildClinical();
    const otherDentist = await createAuthedUser(fx.t, {
      email: 'dr2@example.com',
      name: 'Dr Two'
    });
    const otherDentistId = await insertClinicDentist(fx, otherDentist, '#0011aa');
    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: otherDentistId
      }
    );

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.create, {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId,
        treatmentPlanId
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });

  test('creates a treatment plan with the base visit and an additional visit atomically', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    await fx.t.run((ctx) =>
      ctx.db.patch(visitId, { createdAt: 1_000, updatedAt: 1_000 })
    );

    const scheduledAt = Date.now();
    const createdPlan = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        baseVisitId: visitId,
        additionalVisit: {
          branchId: fx.branchId,
          scheduledAt,
          endTime: scheduledAt + 15 * 60 * 1000,
          status: 'scheduled'
        }
      }
    );
    const visits = await fx.t.run((ctx) =>
      ctx.db
        .query('visits')
        .withIndex('by_treatment_plan', (q) =>
          q.eq('treatmentPlanId', createdPlan.treatmentPlanId)
        )
        .collect()
    );

    expect(visits).toHaveLength(2);
    expect(visits.map((visit) => visit._id).sort()).toEqual(
      [visitId, createdPlan.createdVisitId].sort()
    );
    expect(
      visits.find((visit) => visit._id === createdPlan.createdVisitId)?.scheduledAt
    ).toBe(scheduledAt);
    expect(createdPlan.sortCreatedAt).toBe(new Date(1_000).toISOString());
    expect(createdPlan.visits.map((visit) => visit.id)).toEqual([
      visitId,
      createdPlan.createdVisitId
    ]);
  });

  test('keeps transferred treatment plans sorted at the base visit creation position', async () => {
    const fx = await buildClinical();
    const ids = await fx.t.run(async (ctx) => {
      const plan = (title: string, createdAt: number) =>
        ctx.db.insert('treatmentPlans', {
          clinicId: fx.clinicId,
          patientId: fx.patientId,
          dentistId: fx.ownerDentistId,
          title,
          status: 'active',
          createdAt,
          updatedAt: createdAt
        });
      const visit = (
        treatmentPlanId: Id<'treatmentPlans'>,
        title: string,
        createdAt: number
      ) =>
        ctx.db.insert('visits', {
          clinicId: fx.clinicId,
          patientId: fx.patientId,
          dentistId: fx.ownerDentistId,
          branchId: fx.branchId,
          treatmentPlanId,
          title,
          status: 'scheduled',
          totalPrice: 0,
          createdAt,
          updatedAt: createdAt
        });
      const transferredPlanId = await plan('Transferred later', 9_000);
      const newerPlanId = await plan('Newer plan', 4_000);
      await visit(transferredPlanId, 'Original standalone visit', 1_000);
      await visit(transferredPlanId, 'New plan visit', 9_500);
      await visit(newerPlanId, 'Newer plan visit', 4_000);
      return { newerPlanId, transferredPlanId };
    });

    const plans = await fx.owner.authed.query(api.treatmentPlans.listDetailed, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      limit: 10
    });

    expect(plans.data.map((plan) => plan.id)).toEqual([
      ids.newerPlanId,
      ids.transferredPlanId
    ]);
    expect(
      plans.data.find((plan) => plan.id === ids.transferredPlanId)?.sortCreatedAt
    ).toBe(new Date(1_000).toISOString());
  });
});

describe('visits — archived dentists', () => {
  test('keeps a removed staff dentist name on historical visits', async () => {
    const fx = await buildClinical();
    const staff = await createAuthedUser(fx.t, {
      email: 'archived.dentist@example.com',
      name: 'Dr Archived'
    });
    const dentistId = await insertClinicDentist(fx, staff, '#7744aa', 15);
    const memberId = await fx.t.run(async (ctx) => {
      const dentist = await ctx.db.get(dentistId);
      return dentist?.memberId;
    });
    if (!memberId) throw new Error('archived dentist member missing');

    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId,
      branchId: fx.branchId
    });
    await fx.owner.authed.mutation(api.clinicMembers.remove, {
      clinicId: fx.clinicId,
      memberId
    });

    const [visit, dentistOptions, patientDentists] = await Promise.all([
      fx.owner.authed.query(api.visits.getDetailed, {
        clinicId: fx.clinicId,
        visitId
      }),
      fx.owner.authed.query(api.dentists.summary, {
        clinicId: fx.clinicId,
        mustInclude: dentistId
      }),
      fx.owner.authed.query(api.patients.getDentists, {
        clinicId: fx.clinicId,
        patientId: fx.patientId
      })
    ]);
    const archivedInSummary = dentistOptions.data.find(
      (dentist) => dentist.id === dentistId
    );
    const archivedForPatient = patientDentists.find(
      (dentist) => dentist.id === dentistId
    );

    expect(visit).toMatchObject({
      dentistName: 'Dr Archived',
      isDentistArchived: true
    });
    expect(archivedInSummary).toMatchObject({
      user: { name: 'Dr Archived' },
      isArchived: true
    });
    expect(archivedForPatient).toMatchObject({
      user: { name: 'Dr Archived' },
      isArchived: true
    });
  });
});

describe('visits — tooth treatments', () => {
  test('addToothTreatment persists default tooth scope fields for legacy callers', async () => {
    const fx = await buildClinical(120);
    const { visitId } = await createVisit(fx);
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 11
    });
    const line = await fx.t.run(async (ctx) =>
      ctx.db
        .query('visitToothTreatments')
        .withIndex('by_visit', (q) => q.eq('visitId', visitId))
        .unique()
    );

    expect(response.visit.toothTreatments[0]).toMatchObject({
      toothNumber: 11,
      toothNumbers: [11],
      scope: 'tooth'
    });
    expect(line).toMatchObject({
      toothNumber: 11,
      toothNumbers: [11],
      scope: 'tooth'
    });
  });

  test('addToothTreatment recomputes the visit total to the sum of effective prices', async () => {
    const fx = await buildClinical(120);
    const { visitId } = await createVisit(fx);

    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 11
    });
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12,
      priceOverride: 200
    });

    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));
    expect(visit?.totalPrice).toBe(320);
  });

  test('addToothTreatment rejects a duplicate (visit, tooth, treatment) tuple', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const body = {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 21
    };

    await fx.owner.authed.mutation(api.visits.addToothTreatment, body);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.addToothTreatment, body),
      ERROR_CODES.TOOTH_TREATMENT_DUPLICATE
    );
  });

  test('addToothTreatment persists jaw scope as one row and bills once', async () => {
    const fx = await buildClinical(250);
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Upper jaw cleaning',
      price: 250,
      scope: 'jaw'
    });
    const upperTeeth = getJawTeeth('adult', getJawForTooth(11, 'adult'));
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11,
      toothNumbers: upperTeeth,
      scope: 'jaw'
    });
    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));

    expect(response.visit.toothTreatments[0]).toMatchObject({
      toothNumber: upperTeeth[0],
      toothNumbers: upperTeeth,
      scope: 'jaw',
      effectivePrice: 250
    });
    expect(visit?.totalPrice).toBe(250);
  });

  test('addToothTreatment persists full-mouth scope as one row and bills once', async () => {
    const fx = await buildClinical(400);
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Full mouth treatment',
      price: 400,
      scope: 'full_mouth'
    });
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11,
      toothNumbers: [...ADULT_TOOTH_NUMBERS],
      scope: 'full_mouth'
    });
    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));

    expect(response.visit.toothTreatments[0]).toMatchObject({
      toothNumber: 11,
      toothNumbers: [...ADULT_TOOTH_NUMBERS],
      scope: 'full_mouth',
      effectivePrice: 400
    });
    expect(visit?.totalPrice).toBe(400);
  });

  test('addToothTreatment rejects duplicate scoped placements by tooth set', async () => {
    const fx = await buildClinical(180);
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Upper jaw treatment',
      price: 180,
      scope: 'jaw'
    });
    const upperTeeth = getJawTeeth('adult', 'upper');
    const body = {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11,
      toothNumbers: upperTeeth,
      scope: 'jaw' as const
    };

    await fx.owner.authed.mutation(api.visits.addToothTreatment, body);
    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.addToothTreatment, {
        ...body,
        toothNumber: 21
      }),
      ERROR_CODES.TOOTH_TREATMENT_DUPLICATE
    );
  });

  test('addToothTreatment allows the same jaw treatment on upper and lower jaws', async () => {
    const fx = await buildClinical(150);
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Per-jaw treatment',
      price: 150,
      scope: 'jaw'
    });

    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 31
    });
    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));

    expect(response.visit.toothTreatments).toHaveLength(2);
    expect(visit?.totalPrice).toBe(300);
  });

  test('addToothTreatment rejects jaw scope with a single tooth payload', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Jaw only',
      price: 100,
      scope: 'jaw'
    });

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.addToothTreatment, {
        clinicId: fx.clinicId,
        visitId,
        treatmentId,
        toothNumber: 11,
        toothNumbers: [11],
        scope: 'jaw'
      }),
      ERROR_CODES.TREATMENT_SCOPE_INVALID
    );
  });

  test('addToothTreatment rejects scope that does not match the catalog treatment', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Tooth scoped',
      price: 100,
      scope: 'tooth'
    });

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.addToothTreatment, {
        clinicId: fx.clinicId,
        visitId,
        treatmentId,
        toothNumber: 11,
        scope: 'jaw'
      }),
      ERROR_CODES.TREATMENT_SCOPE_INVALID
    );
  });

  test('seeded tooth-scoped default treatment places on one tooth and bills once', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const treatmentId = await findSeededTreatment(fx, 'حشوة عادية');
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));

    expect(response.visit.toothTreatments[0]).toMatchObject({
      toothNumber: 11,
      toothNumbers: [11],
      scope: 'tooth',
      effectivePrice: 60
    });
    expect(visit?.totalPrice).toBe(60);
  });

  test('seeded full-mouth default treatment expands to all adult teeth from anchor tooth', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const treatmentId = await findSeededTreatment(fx, 'تنظيف اسنان');
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));

    expect(response.visit.toothTreatments[0]).toMatchObject({
      toothNumber: 11,
      toothNumbers: [...ADULT_TOOTH_NUMBERS],
      scope: 'full_mouth',
      effectivePrice: 50
    });
    expect(visit?.totalPrice).toBe(50);
  });

  test('seeded full-mouth default treatment rejects single-tooth placement scope', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const treatmentId = await findSeededTreatment(fx, 'تركيب تقويم');

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.addToothTreatment, {
        clinicId: fx.clinicId,
        visitId,
        treatmentId,
        toothNumber: 11,
        toothNumbers: [11],
        scope: 'tooth'
      }),
      ERROR_CODES.TREATMENT_SCOPE_INVALID
    );
  });

  test('seeded tooth-scoped default treatment rejects jaw placement scope', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const treatmentId = await findSeededTreatment(fx, 'خلع ضرس');

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.addToothTreatment, {
        clinicId: fx.clinicId,
        visitId,
        treatmentId,
        toothNumber: 36,
        scope: 'jaw'
      }),
      ERROR_CODES.TREATMENT_SCOPE_INVALID
    );
  });

  test('jaw scope works in a clinic bootstrapped with default catalog', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Upper jaw prophylaxis',
      price: 180,
      scope: 'jaw'
    });
    const upperTeeth = getJawTeeth('adult', 'upper');
    const response = await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId,
      toothNumber: 11,
      toothNumbers: upperTeeth,
      scope: 'jaw'
    });
    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));

    expect(response.visit.toothTreatments[0]).toMatchObject({
      toothNumber: upperTeeth[0],
      toothNumbers: upperTeeth,
      scope: 'jaw',
      effectivePrice: 180
    });
    expect(visit?.totalPrice).toBe(180);
  });

  test('updateToothTreatment with priceOverride=null clears the override and resets effective price', async () => {
    const fx = await buildClinical(150);
    const { visitId } = await createVisit(fx);
    const { visitToothTreatmentId } = await fx.owner.authed.mutation(
      api.visits.addToothTreatment,
      {
        clinicId: fx.clinicId,
        visitId,
        treatmentId: fx.treatmentId,
        toothNumber: 11,
        priceOverride: 999
      }
    );

    await fx.owner.authed.mutation(api.visits.updateToothTreatment, {
      clinicId: fx.clinicId,
      visitToothTreatmentId,
      priceOverride: null
    });

    const snapshot = await fx.t.run(async (ctx) => ({
      line: await ctx.db.get(visitToothTreatmentId),
      visit: await ctx.db.get(visitId)
    }));
    expect(snapshot.line?.priceOverride).toBeUndefined();
    expect(snapshot.line?.effectivePrice).toBe(150);
    expect(snapshot.visit?.totalPrice).toBe(150);
  });

  test('updateToothTreatment rejects a line from another clinic with TREATMENT_NOT_FOUND', async () => {
    const fx = await buildClinical();
    const t2 = makeTest();
    const other = await bootstrapClinic(t2);
    const foreignLineId = await t2.run(async (ctx) => {
      const member = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', other.owner.userId).eq('clinicId', other.clinicId)
        )
        .unique();
      if (!member) throw new Error('other member missing');
      const dentistId = await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#000000',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const branchId = await ctx.db.insert('branches', {
        clinicId: other.clinicId,
        name: 'Other Branch',
        code: 'OTH',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const patientId = await ctx.db.insert('patients', {
        clinicId: other.clinicId,
        fullName: 'O P',
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const visitId = await ctx.db.insert('visits', {
        clinicId: other.clinicId,
        patientId,
        dentistId,
        branchId,
        status: 'scheduled',
        totalPrice: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const treatmentId = await ctx.db.insert('treatments', {
        clinicId: other.clinicId,
        name: 'X',
        price: 1,
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      return ctx.db.insert('visitToothTreatments', {
        clinicId: other.clinicId,
        visitId,
        treatmentId,
        toothNumber: 11,
        catalogPrice: 1,
        effectivePrice: 1,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    await expectRejectedWithCode(
      fx.owner.authed.mutation(api.visits.updateToothTreatment, {
        clinicId: fx.clinicId,
        visitToothTreatmentId: foreignLineId,
        priceOverride: 50
      }),
      ERROR_CODES.TREATMENT_NOT_FOUND
    );
  });

  test('removeToothTreatment recomputes the visit total downward', async () => {
    const fx = await buildClinical(70);
    const { visitId } = await createVisit(fx);
    const { visitToothTreatmentId } = await fx.owner.authed.mutation(
      api.visits.addToothTreatment,
      {
        clinicId: fx.clinicId,
        visitId,
        treatmentId: fx.treatmentId,
        toothNumber: 11
      }
    );
    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 12
    });

    await fx.owner.authed.mutation(api.visits.removeToothTreatment, {
      clinicId: fx.clinicId,
      visitToothTreatmentId
    });

    const visit = await fx.t.run((ctx) => ctx.db.get(visitId));
    expect(visit?.totalPrice).toBe(70);
  });

  test('batchSync returns scoped addTreatments on changed visits', async () => {
    const fx = await buildClinical(220);
    const createdVisits = await Promise.all(
      Array.from({ length: 2 }, () => createVisit(fx))
    );
    const targetVisitId = createdVisits[1]!.visitId;
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Batch jaw treatment',
      price: 220,
      scope: 'jaw'
    });
    const upperTeeth = getJawTeeth('adult', 'upper');
    const response = await fx.owner.authed.mutation(api.visits.batchSync, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      operations: {
        addTreatments: [
          {
            visitId: targetVisitId,
            body: {
              treatmentId,
              toothNumber: 11,
              toothNumbers: upperTeeth,
              scope: 'jaw'
            }
          }
        ]
      },
      syncInvoices: true
    });

    expect(response.changedVisits.map((visit) => visit.id)).toEqual([
      targetVisitId
    ]);
    expect(response.changedVisits[0]?.toothTreatments[0]).toMatchObject({
      toothNumber: upperTeeth[0],
      toothNumbers: upperTeeth,
      scope: 'jaw',
      effectivePrice: 220
    });
  });

  test('batchSync returns only changed visits instead of the full patient visit list', async () => {
    const fx = await buildClinical(120);
    const createdVisits = await Promise.all(
      Array.from({ length: 3 }, () => createVisit(fx))
    );
    const targetVisitId = createdVisits[1]!.visitId;
    const response = await fx.owner.authed.mutation(api.visits.batchSync, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      operations: {
        addTreatments: [
          {
            visitId: targetVisitId,
            body: { treatmentId: fx.treatmentId, toothNumber: 11 }
          }
        ]
      },
      syncInvoices: true
    });

    expect(response.changedVisits.map((visit) => visit.id)).toEqual([
      targetVisitId
    ]);
    expect(response.changedVisits[0]?.toothTreatments).toHaveLength(1);
    expect(response.removedVisitIds).toEqual([]);
    expect('data' in response).toBe(false);
  });

  test('batchSync creates a visit and adds multiple treatments via placeholder visit id', async () => {
    const fx = await buildClinical(120);
    const branchId = await fx.t.run(async (ctx) => {
      const branch = await ctx.db.get(fx.branchId);
      if (!branch) {
        throw new Error('branch missing');
      }

      return getBranchPublicId(branch);
    });
    const tempClientId = 'temp-create-and-add';
    const scheduledAt = new Date().toISOString();
    const response = await fx.owner.authed.mutation(api.visits.batchSync, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      operations: {
        createVisits: [
          {
            patientId: fx.patientId,
            dentistId: fx.ownerDentistId,
            branchId,
            scheduledAt,
            clientTempId: tempClientId
          }
        ],
        addTreatments: [
          {
            visitId: '__temp_0__',
            body: { treatmentId: fx.treatmentId, toothNumber: 11 }
          },
          {
            visitId: '__temp_0__',
            body: { treatmentId: fx.treatmentId, toothNumber: 12 }
          }
        ]
      },
      syncInvoices: true
    });

    expect(response.createdVisitIds).toHaveLength(1);
    expect(response.createdVisitIdsByClientTempId?.[tempClientId]).toBeDefined();
    expect(response.changedVisits[0]?.toothTreatments).toHaveLength(2);
  });

  test('batchSync creates a visit and adds scoped jaw treatment via placeholder visit id', async () => {
    const fx = await buildClinical(220);
    const { treatmentId } = await createScopedTreatment(fx, {
      name: 'Batch jaw create',
      price: 220,
      scope: 'jaw'
    });
    const upperTeeth = getJawTeeth('adult', 'upper');
    const branchId = await fx.t.run(async (ctx) => {
      const branch = await ctx.db.get(fx.branchId);
      if (!branch) {
        throw new Error('branch missing');
      }

      return getBranchPublicId(branch);
    });
    const response = await fx.owner.authed.mutation(api.visits.batchSync, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      operations: {
        createVisits: [
          {
            patientId: fx.patientId,
            dentistId: fx.ownerDentistId,
            branchId,
            clientTempId: 'temp-jaw-create'
          }
        ],
        addTreatments: [
          {
            visitId: '__temp_0__',
            body: {
              treatmentId,
              toothNumber: 11,
              toothNumbers: upperTeeth,
              scope: 'jaw'
            }
          },
          {
            visitId: '__temp_0__',
            body: { treatmentId: fx.treatmentId, toothNumber: 21 }
          }
        ]
      },
      syncInvoices: true
    });

    expect(response.changedVisits[0]?.toothTreatments).toHaveLength(2);
    expect(response.changedVisits[0]?.toothTreatments[0]).toMatchObject({
      scope: 'jaw',
      toothNumbers: upperTeeth
    });
  });
});

describe('visits — list scoping', () => {
  test('filters upcoming visits with a client-supplied current timestamp', async () => {
    const fx = await buildClinical();
    const visitIds = {
      past: await insertScheduledVisit(
        fx,
        'Past visit',
        LIST_NOW - HALF_HOUR_MS
      ),
      future: await insertScheduledVisit(
        fx,
        'Future visit',
        LIST_NOW + HALF_HOUR_MS
      )
    };
    const visits = await fx.owner.authed.query(api.visits.listDetailed, {
      clinicId: fx.clinicId,
      upcomingOnly: true,
      currentTimestamp: LIST_NOW,
      sortBy: 'scheduledAt',
      sortOrder: 'asc'
    });

    expect(visits.data.map((visit) => visit.id)).toEqual([visitIds.future]);
    expect(visits.data.map((visit) => visit.id)).not.toContain(visitIds.past);
    expect(visits.data[0]?.patientName).toBe('Pat Ient');
  });

  test('paginates upcoming visits by scheduled time before detail hydration', async () => {
    const fx = await buildClinical();
    const visitIds = {
      first: await insertScheduledVisit(
        fx,
        'First future visit',
        LIST_NOW + HALF_HOUR_MS
      ),
      second: await insertScheduledVisit(
        fx,
        'Second future visit',
        LIST_NOW + HALF_HOUR_MS * 2
      )
    };
    const visits = await fx.owner.authed.query(api.visits.listDetailed, {
      clinicId: fx.clinicId,
      upcomingOnly: true,
      currentTimestamp: LIST_NOW,
      sortBy: 'scheduledAt',
      sortOrder: 'asc',
      page: 1,
      limit: 1
    });

    expect(visits.data.map((visit) => visit.id)).toEqual([visitIds.first]);
    expect(visits.meta.hasNextPage).toBe(true);
  });

  test('created-at pagination skips deleted visits before slicing the page', async () => {
    const fx = await buildClinical();
    const visitIds = await fx.t.run(async (ctx) => {
      const base = {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId,
        status: 'scheduled' as const,
        totalPrice: 0
      };
      const active = await ctx.db.insert('visits', {
        ...base,
        title: 'Active visit',
        createdAt: LIST_NOW,
        updatedAt: LIST_NOW
      });
      const deleted = await ctx.db.insert('visits', {
        ...base,
        title: 'Deleted visit',
        deletedAt: LIST_NOW + 1,
        createdAt: LIST_NOW + 1,
        updatedAt: LIST_NOW + 1
      });
      return { active, deleted };
    });
    const visits = await fx.owner.authed.query(api.visits.listDetailed, {
      clinicId: fx.clinicId,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 1
    });

    expect(visits.data.map((visit) => visit.id)).toEqual([visitIds.active]);
    expect(visits.data.map((visit) => visit.id)).not.toContain(visitIds.deleted);
  });
});

describe('visits — patient-scoped list access', () => {
  async function foreignPatientId(fx: ClinicalFixture) {
    const t2 = makeTest();
    const other = await bootstrapClinic(t2);
    return t2.run((ctx) =>
      ctx.db.insert('patients', {
        clinicId: other.clinicId,
        fullName: 'Foreign Patient',
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      })
    );
  }

  test('listDetailed rejects a patient from another clinic', async () => {
    const fx = await buildClinical();
    const otherPatientId = await foreignPatientId(fx);

    await expectRejectedWithCode(
      fx.owner.authed.query(api.visits.listDetailed, {
        clinicId: fx.clinicId,
        patientId: otherPatientId
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('getToothHistoryByPatient rejects a patient from another clinic', async () => {
    const fx = await buildClinical();
    const otherPatientId = await foreignPatientId(fx);

    await expectRejectedWithCode(
      fx.owner.authed.query(api.visits.getToothHistoryByPatient, {
        clinicId: fx.clinicId,
        patientId: otherPatientId
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('getPatientPunctuality rejects a patient from another clinic', async () => {
    const fx = await buildClinical();
    const otherPatientId = await foreignPatientId(fx);

    await expectRejectedWithCode(
      fx.owner.authed.query(api.visits.getPatientPunctuality, {
        clinicId: fx.clinicId,
        patientId: otherPatientId
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('treatmentPlans.listDetailed rejects a patient from another clinic', async () => {
    const fx = await buildClinical();
    const otherPatientId = await foreignPatientId(fx);

    await expectRejectedWithCode(
      fx.owner.authed.query(api.treatmentPlans.listDetailed, {
        clinicId: fx.clinicId,
        patientId: otherPatientId
      }),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });
});

describe('visits — scoped read access', () => {
  async function createScopedReadDentist(
    fx: ClinicalFixture,
    email: string,
    permissionNames: string[]
  ) {
    const user = await createAuthedUser(fx.t, {
      email,
      name: email.split('@')[0] ?? 'Dentist'
    });
    const roleId = await getSystemRoleId(fx.t, 'dentist');
    const { memberId, dentistId } = await fx.t.run(async (ctx) => {
      await ctx.db.patch(user.userId, { activeClinicId: fx.clinicId });
      const memberId = await ctx.db.insert('clinicMembers', {
        userId: user.userId,
        clinicId: fx.clinicId,
        roleId,
        status: 'active',
        joinedAt: Date.now()
      });
      const dentistId = await ctx.db.insert('dentists', {
        memberId,
        color: '#654321',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      return { memberId, dentistId };
    });
    await fx.owner.authed.mutation(api.memberPermissions.setMember, {
      clinicId: fx.clinicId,
      memberId,
      permissionNames
    });

    return { user, dentistId };
  }

  test('getDetailed returns VISIT_NOT_FOUND for another dentist visit in clinic', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const reader = await createScopedReadDentist(fx, 'visit-read-own@example.com', [
      PERMISSIONS.MY_VISITS_READ
    ]);

    await expectRejectedWithCode(
      reader.user.authed.query(api.visits.getDetailed, {
        clinicId: fx.clinicId,
        visitId
      }),
      ERROR_CODES.VISIT_NOT_FOUND
    );
  });

  test('getDetailed returns INSUFFICIENT_PERMISSIONS without visit read permission', async () => {
    const fx = await buildClinical();
    const { visitId } = await createVisit(fx);
    const reader = await createScopedReadDentist(fx, 'visit-read-none@example.com', [
      PERMISSIONS.PATIENTS_READ
    ]);

    await expectRejectedWithCode(
      reader.user.authed.query(api.visits.getDetailed, {
        clinicId: fx.clinicId,
        visitId
      }),
      ERROR_CODES.INSUFFICIENT_PERMISSIONS
    );
  });
});
