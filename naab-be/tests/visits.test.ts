import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { PERMISSIONS } from '../convex/lib/rbac/constants';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest
} from './helpers';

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
