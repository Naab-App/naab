import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  getSystemRoleId,
  makeTest
} from './helpers';

interface ClinicalFixture {
  t: ReturnType<typeof makeTest>;
  clinicId: Id<'clinics'>;
  branchId: Id<'branches'>;
  ownerDentistId: Id<'dentists'>;
  patientId: Id<'patients'>;
  treatmentId: Id<'treatments'>;
  owner: Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
}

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

describe('visits — create', () => {
  test('owner can create a visit by explicitly assigning a dentist', async () => {
    const fx = await buildClinical();

    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });

    const visit = await fx.t.run(async (ctx) => await ctx.db.get(visitId));
    expect(visit?.status).toBe('scheduled');
    expect(visit?.totalPrice).toBe(0);
    expect(visit?.dentistId).toBe(fx.ownerDentistId);
  });

  test('rejects a visit when the patient lives in another clinic', async () => {
    const fx = await buildClinical();
    const t2 = makeTest();
    const other = await bootstrapClinic(t2);
    const otherPatientId = await t2.run(async (ctx) =>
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

    try {
      await fx.owner.authed.mutation(api.visits.create, {
        clinicId: fx.clinicId,
        patientId: otherPatientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId
      });
      throw new Error('expected cross-clinic patient to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test('rejects a treatmentPlanId whose dentist disagrees with the visit dentist', async () => {
    const fx = await buildClinical();

    const otherMember = await fx.t.run(async (ctx) => {
      const otherUserId = await ctx.db.insert('users', {
        email: 'dr2@example.com',
        name: 'Dr Two',
        emailVerificationTime: Date.now()
      });
      const dentistRoleId = await ctx.db
        .query('roles')
        .withIndex('by_name_and_clinic', (q) =>
          q.eq('name', 'dentist').eq('clinicId', null)
        )
        .unique()
        .then((row) => row?._id);
      if (!dentistRoleId) {
        throw new Error('dentist role missing');
      }

      const memberId = await ctx.db.insert('clinicMembers', {
        userId: otherUserId,
        clinicId: fx.clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
      return await ctx.db.insert('dentists', {
        memberId,
        color: '#0011aa',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    const { treatmentPlanId } = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: otherMember
      }
    );

    try {
      await fx.owner.authed.mutation(api.visits.create, {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId,
        treatmentPlanId
      });
      throw new Error('expected plan/dentist mismatch to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }
  });

  test('creates a treatment plan with the base visit and an additional visit atomically', async () => {
    const fx = await buildClinical();
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });
    await fx.t.run(async (ctx) => {
      await ctx.db.patch(visitId, {
        createdAt: 1_000,
        updatedAt: 1_000
      });
    });

    const scheduledAt = Date.now();
    const endTime = scheduledAt + 15 * 60 * 1000;
    const createdPlan = await fx.owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        baseVisitId: visitId,
        additionalVisit: {
          branchId: fx.branchId,
          scheduledAt,
          endTime,
          status: 'scheduled'
        }
      }
    );

    const snapshot = await fx.t.run(async (ctx) => {
      const visits = await ctx.db
        .query('visits')
        .withIndex('by_treatment_plan', (q) =>
          q.eq('treatmentPlanId', createdPlan.treatmentPlanId)
        )
        .collect();

      return { visits };
    });

    expect(snapshot.visits).toHaveLength(2);
    expect(snapshot.visits.map((visit) => visit._id).sort()).toEqual(
      [visitId, createdPlan.createdVisitId].sort()
    );
    expect(
      snapshot.visits.find((visit) => visit._id === createdPlan.createdVisitId)
        ?.scheduledAt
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
      const insertPlan = async (title: string, createdAt: number) =>
        await ctx.db.insert('treatmentPlans', {
          clinicId: fx.clinicId,
          patientId: fx.patientId,
          dentistId: fx.ownerDentistId,
          title,
          status: 'active',
          createdAt,
          updatedAt: createdAt
        });
      const insertVisit = async (
        treatmentPlanId: Id<'treatmentPlans'>,
        title: string,
        createdAt: number
      ) =>
        await ctx.db.insert('visits', {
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
      const transferredPlanId = await insertPlan('Transferred later', 9_000);
      const newerPlanId = await insertPlan('Newer plan', 4_000);

      await insertVisit(transferredPlanId, 'Original standalone visit', 1_000);
      await insertVisit(transferredPlanId, 'New plan visit', 9_500);
      await insertVisit(newerPlanId, 'Newer plan visit', 4_000);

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
      plans.data.find((plan) => plan.id === ids.transferredPlanId)
        ?.sortCreatedAt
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
    const dentistRoleId = await getSystemRoleId(fx.t, 'dentist');
    const setup = await fx.t.run(async (ctx) => {
      const memberId = await ctx.db.insert('clinicMembers', {
        userId: staff.userId,
        clinicId: fx.clinicId,
        roleId: dentistRoleId,
        status: 'active',
        joinedAt: Date.now()
      });
      const dentistId = await ctx.db.insert('dentists', {
        memberId,
        color: '#7744aa',
        commissionRate: 15,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      return { memberId, dentistId };
    });
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: setup.dentistId,
      branchId: fx.branchId
    });

    await fx.owner.authed.mutation(api.clinicMembers.remove, {
      clinicId: fx.clinicId,
      memberId: setup.memberId
    });

    const visit = await fx.owner.authed.query(api.visits.getDetailed, {
      clinicId: fx.clinicId,
      visitId
    });
    const dentistOptions = await fx.owner.authed.query(api.dentists.summary, {
      clinicId: fx.clinicId,
      mustInclude: setup.dentistId
    });
    const patientDentists = await fx.owner.authed.query(
      api.patients.getDentists,
      {
        clinicId: fx.clinicId,
        patientId: fx.patientId
      }
    );

    expect(visit.dentistName).toBe('Dr Archived');
    expect(visit.isDentistArchived).toBe(true);
    expect(
      dentistOptions.data.find((dentist) => dentist.id === setup.dentistId)?.user
        .name
    ).toBe('Dr Archived');
    expect(
      dentistOptions.data.find((dentist) => dentist.id === setup.dentistId)
        ?.isArchived
    ).toBe(true);
    expect(
      patientDentists.find((dentist) => dentist.id === setup.dentistId)?.user
        ?.name
    ).toBe('Dr Archived');
    expect(
      patientDentists.find((dentist) => dentist.id === setup.dentistId)
        ?.isArchived
    ).toBe(true);
  });
});

describe('visits — tooth treatments', () => {
  test('addToothTreatment recomputes the visit total to the sum of effective prices', async () => {
    const fx = await buildClinical(120);
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });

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

    const visit = await fx.t.run(async (ctx) => await ctx.db.get(visitId));
    expect(visit?.totalPrice).toBe(320);
  });

  test('addToothTreatment rejects a duplicate (visit, tooth, treatment) tuple', async () => {
    const fx = await buildClinical();
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });

    await fx.owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId: fx.clinicId,
      visitId,
      treatmentId: fx.treatmentId,
      toothNumber: 21
    });
    try {
      await fx.owner.authed.mutation(api.visits.addToothTreatment, {
        clinicId: fx.clinicId,
        visitId,
        treatmentId: fx.treatmentId,
        toothNumber: 21
      });
      throw new Error('expected duplicate tooth treatment to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.TOOTH_TREATMENT_DUPLICATE);
    }
  });

  test('updateToothTreatment with priceOverride=null clears the override and resets effective price', async () => {
    const fx = await buildClinical(150);
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });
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
      const otherMember = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', other.owner.userId).eq('clinicId', other.clinicId)
        )
        .unique();
      if (!otherMember) {
        throw new Error('other member missing');
      }
      const dentistId = await ctx.db.insert('dentists', {
        memberId: otherMember._id,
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
      return await ctx.db.insert('visitToothTreatments', {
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

    try {
      await fx.owner.authed.mutation(api.visits.updateToothTreatment, {
        clinicId: fx.clinicId,
        visitToothTreatmentId: foreignLineId,
        priceOverride: 50
      });
      throw new Error('expected cross-clinic line to be rejected');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.TREATMENT_NOT_FOUND);
    }
  });

  test('removeToothTreatment recomputes the visit total downward', async () => {
    const fx = await buildClinical(70);
    const { visitId } = await fx.owner.authed.mutation(api.visits.create, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      dentistId: fx.ownerDentistId,
      branchId: fx.branchId
    });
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

    const visit = await fx.t.run(async (ctx) => await ctx.db.get(visitId));
    expect(visit?.totalPrice).toBe(70);
  });

  test('batchSync returns only changed visits instead of the full patient visit list', async () => {
    const fx = await buildClinical(120);
    const createdVisits = await Promise.all(
      [1, 2, 3].map(() =>
        fx.owner.authed.mutation(api.visits.create, {
          clinicId: fx.clinicId,
          patientId: fx.patientId,
          dentistId: fx.ownerDentistId,
          branchId: fx.branchId
        })
      )
    );
    const targetVisitId = createdVisits[1]!.visitId;

    const response = await fx.owner.authed.mutation(api.visits.batchSync, {
      clinicId: fx.clinicId,
      patientId: fx.patientId,
      operations: {
        addTreatments: [
          {
            visitId: targetVisitId,
            body: {
              treatmentId: fx.treatmentId,
              toothNumber: 11
            }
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
});

describe('visits — list scoping', () => {
  test('filters upcoming visits with a client-supplied current timestamp', async () => {
    const fx = await buildClinical();
    const currentTimestamp = Date.UTC(2026, 0, 15, 10, 0, 0, 0);
    const visitIds = await fx.t.run(async (ctx) => {
      const insertVisit = async (
        title: string,
        scheduledAt: number
      ): Promise<Id<'visits'>> =>
        await ctx.db.insert('visits', {
          clinicId: fx.clinicId,
          patientId: fx.patientId,
          dentistId: fx.ownerDentistId,
          branchId: fx.branchId,
          title,
          status: 'scheduled',
          scheduledAt,
          endTime: scheduledAt + 30 * 60 * 1000,
          totalPrice: 0,
          createdAt: currentTimestamp,
          updatedAt: currentTimestamp
        });

      return {
        past: await insertVisit('Past visit', currentTimestamp - 30 * 60 * 1000),
        future: await insertVisit(
          'Future visit',
          currentTimestamp + 30 * 60 * 1000
        )
      };
    });

    const visits = await fx.owner.authed.query(api.visits.listDetailed, {
      clinicId: fx.clinicId,
      upcomingOnly: true,
      currentTimestamp,
      sortBy: 'scheduledAt',
      sortOrder: 'asc'
    });

    expect(visits.data.map((visit) => visit.id)).toEqual([visitIds.future]);
    expect(visits.data.map((visit) => visit.id)).not.toContain(visitIds.past);
    expect(visits.data[0]?.patientName).toBe('Pat Ient');
  });

  test('paginates upcoming visits by scheduled time before detail hydration', async () => {
    const fx = await buildClinical();
    const currentTimestamp = Date.UTC(2026, 0, 15, 10, 0, 0, 0);
    const visitIds = await fx.t.run(async (ctx) => {
      const insertVisit = async (
        title: string,
        scheduledAt: number
      ): Promise<Id<'visits'>> =>
        await ctx.db.insert('visits', {
          clinicId: fx.clinicId,
          patientId: fx.patientId,
          dentistId: fx.ownerDentistId,
          branchId: fx.branchId,
          title,
          status: 'scheduled',
          scheduledAt,
          endTime: scheduledAt + 30 * 60 * 1000,
          totalPrice: 0,
          createdAt: currentTimestamp,
          updatedAt: currentTimestamp
        });

      return {
        first: await insertVisit(
          'First future visit',
          currentTimestamp + 30 * 60 * 1000
        ),
        second: await insertVisit(
          'Second future visit',
          currentTimestamp + 60 * 60 * 1000
        )
      };
    });

    const visits = await fx.owner.authed.query(api.visits.listDetailed, {
      clinicId: fx.clinicId,
      upcomingOnly: true,
      currentTimestamp,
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
    const baseTimestamp = Date.UTC(2026, 0, 15, 10, 0, 0, 0);
    const visitIds = await fx.t.run(async (ctx) => {
      const active = await ctx.db.insert('visits', {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId,
        title: 'Active visit',
        status: 'scheduled',
        totalPrice: 0,
        createdAt: baseTimestamp,
        updatedAt: baseTimestamp
      });
      const deleted = await ctx.db.insert('visits', {
        clinicId: fx.clinicId,
        patientId: fx.patientId,
        dentistId: fx.ownerDentistId,
        branchId: fx.branchId,
        title: 'Deleted visit',
        status: 'scheduled',
        totalPrice: 0,
        deletedAt: baseTimestamp + 1,
        createdAt: baseTimestamp + 1,
        updatedAt: baseTimestamp + 1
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
    expect(visits.data.map((visit) => visit.id)).not.toContain(
      visitIds.deleted
    );
  });
});
