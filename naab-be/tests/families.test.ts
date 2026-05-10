import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { bootstrapClinic, expectAppErrorCode, makeTest } from './helpers';

describe('families — create', () => {
  test('creates an empty family with no head', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family'
    });

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.name).toBe('Khan Family');
    expect(family?.headPatientId).toBeUndefined();
    expect(family?.deletedAt).toBeUndefined();
  });

  test('creates a family with a head patient and links the patient back to it', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family',
      headPatientId: patientId
    });

    const snapshot = await t.run(async (ctx) => ({
      family: await ctx.db.get(familyId),
      patient: await ctx.db.get(patientId)
    }));
    expect(snapshot.family?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(familyId);
  });

  test('rejects unknown headPatientId', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });

    await owner.authed.mutation(api.patients.remove, { clinicId, patientId });

    try {
      await owner.authed.mutation(api.families.create, {
        clinicId,
        name: 'Khan Family',
        headPatientId: patientId
      });
      throw new Error('expected create to reject deleted head patient');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test('moving a patient to a new family clears the prior family head', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });
    const { familyId: firstFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'First Family',
        headPatientId: patientId
      }
    );
    const { familyId: secondFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Second Family',
        headPatientId: patientId
      }
    );

    const snapshot = await t.run(async (ctx) => ({
      first: await ctx.db.get(firstFamilyId),
      second: await ctx.db.get(secondFamilyId),
      patient: await ctx.db.get(patientId)
    }));

    expect(snapshot.first?.headPatientId).toBeUndefined();
    expect(snapshot.second?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(secondFamilyId);
  });
});

describe('families — update', () => {
  test('renames the family', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Old Name'
    });
    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId,
      name: 'New Name'
    });

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.name).toBe('New Name');
  });

  test('clears the head when headPatientId is set to null', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family',
      headPatientId: patientId
    });

    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId,
      headPatientId: null
    });

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.headPatientId).toBeUndefined();
  });

  test('reassigning the head from one family to another clears the prior family head', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });
    const { familyId: firstFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'First Family',
        headPatientId: patientId
      }
    );
    const { familyId: secondFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Second Family'
      }
    );

    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId: secondFamilyId,
      headPatientId: patientId
    });

    const snapshot = await t.run(async (ctx) => ({
      first: await ctx.db.get(firstFamilyId),
      second: await ctx.db.get(secondFamilyId),
      patient: await ctx.db.get(patientId)
    }));

    expect(snapshot.first?.headPatientId).toBeUndefined();
    expect(snapshot.second?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(secondFamilyId);
  });

  test('reassigning the head within the same family is a no-op for the patient', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family',
      headPatientId: patientId
    });

    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId,
      headPatientId: patientId
    });

    const snapshot = await t.run(async (ctx) => ({
      family: await ctx.db.get(familyId),
      patient: await ctx.db.get(patientId)
    }));
    expect(snapshot.family?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(familyId);
  });
});

describe('families — patient updates affecting the family head', () => {
  test('updating a patient out of their family clears the family head if they were it', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: 'Ali Khan'
    });
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family',
      headPatientId: patientId
    });

    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId,
      familyId: null
    });

    const snapshot = await t.run(async (ctx) => ({
      family: await ctx.db.get(familyId),
      patient: await ctx.db.get(patientId)
    }));

    expect(snapshot.family?.headPatientId).toBeUndefined();
    expect(snapshot.patient?.familyId).toBeUndefined();
  });
});

describe('families — get / list', () => {
  test('get returns the family with its non-deleted members only', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family'
    });
    const { id: alive } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Alive Khan',
        familyId
      }
    );
    const { id: removed } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Removed Khan',
        familyId
      }
    );
    await owner.authed.mutation(api.patients.remove, {
      clinicId,
      patientId: removed
    });

    const result = await owner.authed.query(api.families.get, {
      clinicId,
      familyId
    });

    expect(result.members).toHaveLength(1);
    expect(result.members[0]).toMatchObject({
      id: alive,
      fullName: 'Alive Khan',
      isHead: false
    });
  });

  test('list excludes soft-deleted families', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId: keep } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Keep'
      }
    );
    const { familyId: drop } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Drop'
      }
    );
    await owner.authed.mutation(api.families.remove, {
      clinicId,
      familyId: drop
    });

    const families = await owner.authed.query(api.families.list, { clinicId });
    expect(families.data.map((family) => family.id)).toEqual([keep]);
  });
});

describe('families — remove (cascade)', () => {
  test('soft-deletes the family and unlinks every alive patient', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Khan Family'
    });
    const { id: a } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'A Khan',
        familyId
      }
    );
    const { id: b } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'B Khan',
        familyId
      }
    );

    await owner.authed.mutation(api.families.remove, { clinicId, familyId });

    const snapshot = await t.run(async (ctx) => ({
      family: await ctx.db.get(familyId),
      a: await ctx.db.get(a),
      b: await ctx.db.get(b)
    }));

    expect(snapshot.family?.deletedAt).toBeTypeOf('number');
    expect(snapshot.family?.headPatientId).toBeUndefined();
    expect(snapshot.a?.familyId).toBeUndefined();
    expect(snapshot.b?.familyId).toBeUndefined();
    expect(snapshot.a?.deletedAt).toBeUndefined();
    expect(snapshot.b?.deletedAt).toBeUndefined();
  });
});
