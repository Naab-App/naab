import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import * as familyFunctions from '../convex/families';
import { bootstrapClinic, makeTest } from './helpers';

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>['owner'];
type TestRunCtx = Parameters<Parameters<T['run']>[0]>[0];

const manageMembers = (
  familyFunctions as unknown as { manageMembers: typeof familyFunctions.update }
).manageMembers;

function numericRuleFilter(field: string, operator: string, value: number): string {
  return JSON.stringify({
    kind: 'group',
    op: 'and',
    children: [{ kind: 'rule', field, operator, value }]
  });
}

function pageMeta(total: number, limit = 10) {
  return {
    total,
    page: 1,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasNextPage: false,
    hasPrevPage: false
  };
}

async function createPatient(
  owner: Owner,
  clinicId: Id<'clinics'>,
  fullName: string
) {
  const { id } = await owner.authed.mutation(api.patients.create, {
    clinicId,
    fullName
  });
  return id;
}

async function createFamily(
  owner: Owner,
  clinicId: Id<'clinics'>,
  name: string,
  headPatientId?: Id<'patients'>
) {
  const { familyId } = await owner.authed.mutation(api.families.create, {
    clinicId,
    name,
    ...(headPatientId ? { headPatientId } : {})
  });
  return familyId;
}

async function assignFamily(
  owner: Owner,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>,
  familyId: Id<'families'>
) {
  await owner.authed.mutation(api.patients.update, {
    clinicId,
    patientId,
    familyId
  });
}

async function insertVisitContext(
  t: T,
  owner: Owner,
  clinicId: Id<'clinics'>
) {
  return await t.run(async (ctx: TestRunCtx) => {
    const member = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user_and_clinic', (q) =>
        q.eq('userId', owner.userId).eq('clinicId', clinicId)
      )
      .unique();
    if (!member) throw new Error('owner clinic member missing');

    const now = Date.now();
    return {
      dentistId: await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#2563eb',
        commissionRate: 0,
        createdAt: now,
        updatedAt: now
      }),
      branchId: await ctx.db.insert('branches', {
        clinicId,
        name: 'Main',
        code: 'MAIN',
        isMain: true,
        createdAt: now,
        updatedAt: now
      }),
      future: now + 86_400_000
    };
  });
}

describe('families contract', () => {
  test('list returns paginated family summaries with head names and member counts', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const alphaHeadId = await createPatient(owner, clinicId, 'Zayed Alpha');
    const alphaMemberId = await createPatient(owner, clinicId, 'Amir Alpha');
    const alphaFamilyId = await createFamily(
      owner,
      clinicId,
      'Alpha Family',
      alphaHeadId
    );
    await assignFamily(owner, clinicId, alphaMemberId, alphaFamilyId);

    const betaHeadId = await createPatient(owner, clinicId, 'Basil Beta');
    const betaFamilyId = await createFamily(
      owner,
      clinicId,
      'Beta Family',
      betaHeadId
    );

    const result = await owner.authed.query(familyFunctions.list, { clinicId });
    const byId = new Map(result.data.map((family) => [family.id, family]));

    expect(result.meta).toEqual(pageMeta(2));
    expect(byId.get(alphaFamilyId)).toMatchObject({
      id: alphaFamilyId,
      name: 'Alpha Family',
      headPatientId: alphaHeadId,
      headPatientName: 'Zayed Alpha',
      organizationId: clinicId,
      memberCount: 2
    });
    expect(byId.get(betaFamilyId)).toMatchObject({
      id: betaFamilyId,
      name: 'Beta Family',
      headPatientId: betaHeadId,
      headPatientName: 'Basil Beta',
      organizationId: clinicId,
      memberCount: 1
    });
  });

  test('list applies search, filter, sorting, and pagination', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const alphaHeadId = await createPatient(
      owner,
      clinicId,
      'Nadia Search Match'
    );
    const alphaMemberId = await createPatient(
      owner,
      clinicId,
      'Second Alpha Member'
    );
    const alphaFamilyId = await createFamily(
      owner,
      clinicId,
      'Alpha Searchable Family',
      alphaHeadId
    );
    await assignFamily(owner, clinicId, alphaMemberId, alphaFamilyId);

    const betaHeadId = await createPatient(owner, clinicId, 'Beta Search Head');
    await createFamily(owner, clinicId, 'Beta Family', betaHeadId);

    const result = await owner.authed.query(familyFunctions.list, {
      clinicId,
      search: 'nadia',
      filter: numericRuleFilter('memberCount', 'gt', 1),
      sortBy: 'memberCount',
      sortOrder: 'desc',
      page: 1,
      limit: 1
    });

    expect(result.meta).toEqual(pageMeta(1, 1));
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      id: alphaFamilyId,
      headPatientName: 'Nadia Search Match',
      memberCount: 2
    });
  });

  test('list filters useful family work queues from backend data', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const duesPatientId = await createPatient(owner, clinicId, 'Dues Patient');
    const upcomingPatientId = await createPatient(
      owner,
      clinicId,
      'Upcoming Patient'
    );
    const quietPatientId = await createPatient(owner, clinicId, 'Quiet Patient');

    const duesFamilyId = await createFamily(
      owner,
      clinicId,
      'Dues Family',
      duesPatientId
    );
    const upcomingFamilyId = await createFamily(
      owner,
      clinicId,
      'Upcoming Family',
      upcomingPatientId
    );
    await createFamily(owner, clinicId, 'Quiet Family', quietPatientId);
    const emptyFamilyId = await createFamily(owner, clinicId, 'Empty Family');

    const setup = await insertVisitContext(t, owner, clinicId);
    const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
      clinicId,
      name: 'Family Balance Treatment',
      price: 250
    });
    const { visitId: duesVisitId } = await owner.authed.mutation(
      api.visits.create,
      { clinicId, patientId: duesPatientId, dentistId: setup.dentistId, branchId: setup.branchId }
    );
    await owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId,
      visitId: duesVisitId,
      treatmentId,
      toothNumber: 11
    });
    await owner.authed.mutation(api.invoices.create, { clinicId, visitId: duesVisitId });
    await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId: upcomingPatientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId,
      status: 'scheduled',
      scheduledAt: setup.future,
      endTime: setup.future + 30 * 60 * 1000
    });
    await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId: quietPatientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId,
      status: 'scheduled',
      scheduledAt: Date.now() - 86_400_000
    });

    const listIds = async (filter: string) =>
      (
        await owner.authed.query(familyFunctions.list, { clinicId, filter })
      ).data.map((family) => family.id);

    expect(await listIds(numericRuleFilter('familyTotalUnpaid', 'gt', 0))).toEqual([
      duesFamilyId
    ]);
    expect(await listIds(numericRuleFilter('upcomingVisitCount', 'gt', 0))).toEqual([
      upcomingFamilyId
    ]);
    expect(await listIds(numericRuleFilter('memberCount', 'eq', 0))).toEqual([
      emptyFamilyId
    ]);
  });

  test('get returns a family detail dto with head flags and linked members', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const headPatientId = await createPatient(owner, clinicId, 'Head Patient');
    const activeMemberId = await createPatient(owner, clinicId, 'Active Member');
    const familyId = await createFamily(
      owner,
      clinicId,
      'Detailed Family',
      headPatientId
    );

    await assignFamily(owner, clinicId, activeMemberId, familyId);

    const family = await owner.authed.query(familyFunctions.get, {
      clinicId,
      familyId
    });

    expect(family).toMatchObject({
      id: familyId,
      name: 'Detailed Family',
      headPatientId,
      headPatientName: 'Head Patient',
      organizationId: clinicId,
      memberCount: 2
    });
    expect(family.stats).toMatchObject({
      memberCount: 2,
      totalInvoiced: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      balance: 0,
      availableBalance: 0,
      visitCount: 0,
      upcomingVisitCount: 0,
      lastVisitAt: null
    });
    expect(family.members).toMatchObject([
      {
        id: headPatientId,
        fullName: 'Head Patient',
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        isHead: true
      },
      {
        id: activeMemberId,
        fullName: 'Active Member',
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        isHead: false
      }
    ]);
  });

  test('get returns family detail stats and member financial fields', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const headPatientId = await createPatient(owner, clinicId, 'Billing Head');
    const memberPatientId = await createPatient(
      owner,
      clinicId,
      'Upcoming Member'
    );
    const familyId = await createFamily(
      owner,
      clinicId,
      'Stats Family',
      headPatientId
    );
    await assignFamily(owner, clinicId, memberPatientId, familyId);

    const setup = await insertVisitContext(t, owner, clinicId);
    const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
      clinicId,
      name: 'Family Detail Treatment',
      price: 300
    });
    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId: headPatientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId
    });
    await owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId,
      visitId,
      treatmentId,
      toothNumber: 11
    });
    const { invoiceId } = await owner.authed.mutation(api.invoices.create, {
      clinicId,
      visitId
    });
    await owner.authed.mutation(api.payments.create, {
      clinicId,
      invoiceId,
      paidByPatientId: headPatientId,
      amount: 125,
      method: 'cash'
    });
    await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId: memberPatientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId,
      status: 'scheduled',
      scheduledAt: setup.future,
      endTime: setup.future + 30 * 60 * 1000
    });

    const family = await owner.authed.query(familyFunctions.get, {
      clinicId,
      familyId
    });
    const headMember = family.members.find(
      (member) => member.id === headPatientId
    );
    const upcomingMember = family.members.find(
      (member) => member.id === memberPatientId
    );

    expect(family.stats).toMatchObject({
      memberCount: 2,
      totalInvoiced: 300,
      totalPaid: 125,
      totalUnpaid: 175,
      balance: 0,
      availableBalance: 0,
      visitCount: 2,
      upcomingVisitCount: 1
    });
    expect(family.stats.lastVisitAt).toEqual(expect.any(String));
    expect(headMember).toMatchObject({
      id: headPatientId,
      customId: null,
      fullName: 'Billing Head',
      phone: null,
      email: null,
      totalInvoiced: 300,
      totalPaid: 125,
      totalUnpaid: 175,
      balance: 0,
      availableBalance: 0,
      visitCount: 1,
      isHead: true
    });
    expect(headMember?.lastVisitAt).toEqual(expect.any(String));
    expect(upcomingMember).toMatchObject({
      id: memberPatientId,
      fullName: 'Upcoming Member',
      totalInvoiced: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      visitCount: 1,
      isHead: false
    });
    expect(upcomingMember?.lastVisitAt).toEqual(expect.any(String));
  });

  test('manageMembers reassigns patients across families and keeps head pointers coherent', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const originalHeadId = await createPatient(
      owner,
      clinicId,
      'Original Source Head'
    );
    const sourceMemberId = await createPatient(owner, clinicId, 'Source Member');
    const incomingHeadId = await createPatient(
      owner,
      clinicId,
      'Incoming Target Head'
    );

    const sourceFamilyId = await createFamily(
      owner,
      clinicId,
      'Source Family',
      originalHeadId
    );
    await assignFamily(owner, clinicId, sourceMemberId, sourceFamilyId);
    const targetFamilyId = await createFamily(
      owner,
      clinicId,
      'Target Family',
      incomingHeadId
    );

    const result = await owner.authed.mutation(manageMembers, {
      clinicId,
      familyId: sourceFamilyId,
      memberPatientIds: [sourceMemberId, incomingHeadId],
      headPatientId: incomingHeadId
    });

    const [sourceFamily, targetFamily, originalHead, incomingHead] =
      await Promise.all([
        owner.authed.query(familyFunctions.get, { clinicId, familyId: sourceFamilyId }),
        owner.authed.query(familyFunctions.get, { clinicId, familyId: targetFamilyId }),
        owner.authed.query(api.patients.get, {
          clinicId,
          currentTimestamp: Date.now(),
          patientId: originalHeadId
        }),
        owner.authed.query(api.patients.get, {
          clinicId,
          currentTimestamp: Date.now(),
          patientId: incomingHeadId
        })
      ]);

    expect(result).toMatchObject(sourceFamily);
    expect(result.familyId).toBe(sourceFamilyId);
    expect(sourceFamily).toMatchObject({
      id: sourceFamilyId,
      headPatientId: incomingHeadId,
      headPatientName: 'Incoming Target Head',
      memberCount: 2
    });
    expect(sourceFamily.members).toMatchObject([
      { id: sourceMemberId, fullName: 'Source Member', isHead: false },
      { id: incomingHeadId, fullName: 'Incoming Target Head', isHead: true }
    ]);
    expect(targetFamily).toMatchObject({
      id: targetFamilyId,
      headPatientId: null,
      headPatientName: null,
      memberCount: 0,
      members: []
    });
    expect(originalHead.familyId).toBeNull();
    expect(incomingHead.familyId).toBe(sourceFamilyId);
  });

  test('removeMember unlinks a patient and clears the head pointer when needed', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const headPatientId = await createPatient(owner, clinicId, 'Head To Remove');
    const memberPatientId = await createPatient(
      owner,
      clinicId,
      'Remaining Member'
    );
    const familyId = await createFamily(
      owner,
      clinicId,
      'Removal Family',
      headPatientId
    );
    await assignFamily(owner, clinicId, memberPatientId, familyId);

    const result = await owner.authed.mutation(familyFunctions.removeMember, {
      clinicId,
      familyId,
      patientId: headPatientId
    });
    const [family, removedHead] = await Promise.all([
      owner.authed.query(familyFunctions.get, { clinicId, familyId }),
      owner.authed.query(api.patients.get, {
        clinicId,
        currentTimestamp: Date.now(),
        patientId: headPatientId
      })
    ]);

    expect(result).toMatchObject({
      id: familyId,
      familyId,
      headPatientId: memberPatientId,
      headPatientName: 'Remaining Member',
      memberCount: 1
    });
    expect(family).toMatchObject({
      id: familyId,
      headPatientId: memberPatientId,
      headPatientName: 'Remaining Member',
      memberCount: 1
    });
    expect(family.members).toMatchObject([
      { id: memberPatientId, fullName: 'Remaining Member', isHead: true }
    ]);
    expect(removedHead.familyId).toBeNull();
  });
});
