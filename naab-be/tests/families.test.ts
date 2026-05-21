import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  makeTest
} from './helpers';

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];

async function setup() {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  return { t, owner, clinicId };
}

async function createPatient(
  owner: Owner,
  clinicId: Id<'clinics'>,
  fullName: string,
  familyId?: Id<'families'>
) {
  return owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName,
    ...(familyId !== undefined ? { familyId } : {})
  });
}

async function createFamily(
  owner: Owner,
  clinicId: Id<'clinics'>,
  name: string,
  headPatientId?: Id<'patients'>
) {
  return owner.authed.mutation(api.families.create, {
    clinicId,
    name,
    ...(headPatientId !== undefined ? { headPatientId } : {})
  });
}

async function familyPatientSnapshot(
  t: T,
  familyId: Id<'families'>,
  patientId: Id<'patients'>
) {
  return t.run(async (ctx) => ({
    family: await ctx.db.get(familyId),
    patient: await ctx.db.get(patientId)
  }));
}

async function twoFamiliesSnapshot(
  t: T,
  firstFamilyId: Id<'families'>,
  secondFamilyId: Id<'families'>,
  patientId: Id<'patients'>
) {
  return t.run(async (ctx) => ({
    first: await ctx.db.get(firstFamilyId),
    second: await ctx.db.get(secondFamilyId),
    patient: await ctx.db.get(patientId)
  }));
}

describe('families — create', () => {
  test('creates an empty family with no head', async () => {
    const { t, owner, clinicId } = await setup();
    const { familyId } = await createFamily(owner, clinicId, 'Khan Family');

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.name).toBe('Khan Family');
    expect(family?.headPatientId).toBeUndefined();
    expect(family?.deletedAt).toBeUndefined();
  });

  test('creates a family with a head patient and links the patient back to it', async () => {
    const { t, owner, clinicId } = await setup();
    const { id: patientId } = await createPatient(owner, clinicId, 'Ali Khan');
    const { familyId } = await createFamily(
      owner,
      clinicId,
      'Khan Family',
      patientId
    );

    const snapshot = await familyPatientSnapshot(t, familyId, patientId);
    expect(snapshot.family?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(familyId);
  });

  test('rejects a headPatientId from another clinic', async () => {
    const t = makeTest();
    const primary = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: 'other-family-owner@example.com',
      name: 'Other Family Owner'
    });
    const other = await otherOwner.authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });
    const { id: patientId } = await createPatient(
      otherOwner,
      other.clinicId,
      'Ali Khan'
    );

    await expectRejectedWithCode(
      createFamily(primary.owner, primary.clinicId, 'Khan Family', patientId),
      ERROR_CODES.PATIENT_NOT_FOUND
    );
  });

  test('moving a patient to a new family clears the prior family head', async () => {
    const { t, owner, clinicId } = await setup();
    const { id: patientId } = await createPatient(owner, clinicId, 'Ali Khan');
    const { familyId: firstFamilyId } = await createFamily(
      owner,
      clinicId,
      'First Family',
      patientId
    );
    const { familyId: secondFamilyId } = await createFamily(
      owner,
      clinicId,
      'Second Family',
      patientId
    );

    const snapshot = await twoFamiliesSnapshot(
      t,
      firstFamilyId,
      secondFamilyId,
      patientId
    );
    expect(snapshot.first?.headPatientId).toBeUndefined();
    expect(snapshot.second?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(secondFamilyId);
  });
});

describe('families — update', () => {
  test('renames the family', async () => {
    const { t, owner, clinicId } = await setup();
    const { familyId } = await createFamily(owner, clinicId, 'Old Name');
    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId,
      name: 'New Name'
    });

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.name).toBe('New Name');
  });

  test('clears the head when headPatientId is set to null', async () => {
    const { t, owner, clinicId } = await setup();
    const { id: patientId } = await createPatient(owner, clinicId, 'Ali Khan');
    const { familyId } = await createFamily(
      owner,
      clinicId,
      'Khan Family',
      patientId
    );
    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId,
      headPatientId: null
    });

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.headPatientId).toBeUndefined();
  });

  test('reassigning the head from one family to another clears the prior family head', async () => {
    const { t, owner, clinicId } = await setup();
    const { id: patientId } = await createPatient(owner, clinicId, 'Ali Khan');
    const { familyId: firstFamilyId } = await createFamily(
      owner,
      clinicId,
      'First Family',
      patientId
    );
    const { familyId: secondFamilyId } = await createFamily(
      owner,
      clinicId,
      'Second Family'
    );
    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId: secondFamilyId,
      headPatientId: patientId
    });

    const snapshot = await twoFamiliesSnapshot(
      t,
      firstFamilyId,
      secondFamilyId,
      patientId
    );
    expect(snapshot.first?.headPatientId).toBeUndefined();
    expect(snapshot.second?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(secondFamilyId);
  });

  test('reassigning the head within the same family is a no-op for the patient', async () => {
    const { t, owner, clinicId } = await setup();
    const { id: patientId } = await createPatient(owner, clinicId, 'Ali Khan');
    const { familyId } = await createFamily(
      owner,
      clinicId,
      'Khan Family',
      patientId
    );
    await owner.authed.mutation(api.families.update, {
      clinicId,
      familyId,
      headPatientId: patientId
    });

    const snapshot = await familyPatientSnapshot(t, familyId, patientId);
    expect(snapshot.family?.headPatientId).toBe(patientId);
    expect(snapshot.patient?.familyId).toBe(familyId);
  });
});

describe('families — patient updates affecting the family head', () => {
  test('updating a patient out of their family clears the family head if they were it', async () => {
    const { t, owner, clinicId } = await setup();
    const { id: patientId } = await createPatient(owner, clinicId, 'Ali Khan');
    const { familyId } = await createFamily(
      owner,
      clinicId,
      'Khan Family',
      patientId
    );
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId,
      familyId: null
    });

    const snapshot = await familyPatientSnapshot(t, familyId, patientId);
    expect(snapshot.family?.headPatientId).toBeUndefined();
    expect(snapshot.patient?.familyId).toBeUndefined();
  });
});

describe('families — get / list', () => {
  test('get returns the family with its linked members', async () => {
    const { owner, clinicId } = await setup();
    const { familyId } = await createFamily(owner, clinicId, 'Khan Family');
    const { id: memberId } = await createPatient(
      owner,
      clinicId,
      'Alive Khan',
      familyId
    );

    const result = await owner.authed.query(api.families.get, {
      clinicId,
      familyId
    });
    expect(result.members).toHaveLength(1);
    expect(result.members[0]).toMatchObject({
      id: memberId,
      fullName: 'Alive Khan',
      isHead: false
    });
  });
});
