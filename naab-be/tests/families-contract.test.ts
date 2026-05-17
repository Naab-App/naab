import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import * as familyFunctions from "../convex/families";
import { bootstrapClinic, makeTest } from "./helpers";

function memberCountGreaterThanFilter(value: number): string {
  return numericRuleFilter('memberCount', 'gt', value);
}

function numericRuleFilter(
  field: string,
  operator: string,
  value: number
): string {
  return JSON.stringify({
    kind: "group",
    op: "and",
    children: [
      {
        kind: "rule",
        field,
        operator,
        value,
      },
    ],
  });
}

describe("families contract", () => {
  test("list returns paginated family summaries with head names and member counts", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: alphaHeadId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Zayed Alpha",
      },
    );
    const { id: alphaMemberId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Amir Alpha",
      },
    );
    const { familyId: alphaFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: "Alpha Family",
        headPatientId: alphaHeadId,
      },
    );
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: alphaMemberId,
      familyId: alphaFamilyId,
    });

    const { id: betaHeadId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Basil Beta",
      },
    );
    const { familyId: betaFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: "Beta Family",
        headPatientId: betaHeadId,
      },
    );

    const result = await owner.authed.query(familyFunctions.list, { clinicId });
    const byId = new Map(result.data.map((family) => [family.id, family]));

    expect(result.meta).toEqual({
      total: 2,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(byId.get(alphaFamilyId)).toMatchObject({
      id: alphaFamilyId,
      name: "Alpha Family",
      headPatientId: alphaHeadId,
      headPatientName: "Zayed Alpha",
      organizationId: clinicId,
      memberCount: 2,
    });
    expect(byId.get(betaFamilyId)).toMatchObject({
      id: betaFamilyId,
      name: "Beta Family",
      headPatientId: betaHeadId,
      headPatientName: "Basil Beta",
      organizationId: clinicId,
      memberCount: 1,
    });
  });

  test("list applies search, filter, sorting, and pagination", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: alphaHeadId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Nadia Search Match",
      },
    );
    const { id: alphaMemberId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Second Alpha Member",
      },
    );
    const { familyId: alphaFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: "Alpha Searchable Family",
        headPatientId: alphaHeadId,
      },
    );
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: alphaMemberId,
      familyId: alphaFamilyId,
    });

    const { id: betaHeadId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Beta Search Head",
      },
    );
    await owner.authed.mutation(api.families.create, {
      clinicId,
      name: "Beta Family",
      headPatientId: betaHeadId,
    });

    const result = await owner.authed.query(familyFunctions.list, {
      clinicId,
      search: "nadia",
      filter: memberCountGreaterThanFilter(1),
      sortBy: "memberCount",
      sortOrder: "desc",
      page: 1,
      limit: 1,
    });

    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      id: alphaFamilyId,
      headPatientName: "Nadia Search Match",
      memberCount: 2,
    });
  });

  test('list filters useful family work queues from backend data', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: duesPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Dues Patient'
      }
    );
    const { id: upcomingPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Upcoming Patient'
      }
    );
    const { id: quietPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Quiet Patient'
      }
    );

    const { familyId: duesFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Dues Family',
        headPatientId: duesPatientId
      }
    );
    const { familyId: upcomingFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Upcoming Family',
        headPatientId: upcomingPatientId
      }
    );
    await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Quiet Family',
      headPatientId: quietPatientId
    });
    const { familyId: emptyFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: 'Empty Family'
      }
    );

    const setup = await t.run(async (ctx) => {
      const member = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique();
      if (!member) {
        throw new Error('owner clinic member missing');
      }

      const dentistId = await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#2563eb',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const branchId = await ctx.db.insert('branches', {
        clinicId,
        name: 'Main',
        code: 'MAIN',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const future = Date.now() + 86_400_000;

      return { dentistId, branchId, future };
    });

    const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
      clinicId,
      name: 'Family Balance Treatment',
      price: 250
    });
    const { visitId: duesVisitId } = await owner.authed.mutation(
      api.visits.create,
      {
        clinicId,
        patientId: duesPatientId,
        dentistId: setup.dentistId,
        branchId: setup.branchId
      }
    );
    await owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId,
      visitId: duesVisitId,
      treatmentId,
      toothNumber: 11
    });
    await owner.authed.mutation(api.invoices.create, {
      clinicId,
      visitId: duesVisitId
    });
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

    const outstanding = await owner.authed.query(familyFunctions.list, {
      clinicId,
      filter: numericRuleFilter('familyTotalUnpaid', 'gt', 0)
    });
    const upcoming = await owner.authed.query(familyFunctions.list, {
      clinicId,
      filter: numericRuleFilter('upcomingVisitCount', 'gt', 0)
    });
    const noMembers = await owner.authed.query(familyFunctions.list, {
      clinicId,
      filter: numericRuleFilter('memberCount', 'eq', 0)
    });

    expect(outstanding.data.map((family) => family.id)).toEqual([duesFamilyId]);
    expect(upcoming.data.map((family) => family.id)).toEqual([
      upcomingFamilyId
    ]);
    expect(noMembers.data.map((family) => family.id)).toEqual([emptyFamilyId]);
  });

  test('get returns a family detail dto with head flags and live members only', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: headPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Head Patient",
      },
    );
    const { id: activeMemberId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Active Member",
      },
    );
    const { id: removedMemberId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Removed Member",
      },
    );
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: "Detailed Family",
      headPatientId,
    });

    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: activeMemberId,
      familyId,
    });
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: removedMemberId,
      familyId,
    });
    await owner.authed.mutation(api.patients.remove, {
      clinicId,
      patientId: removedMemberId,
    });

    const family = await owner.authed.query(familyFunctions.get, {
      clinicId,
      familyId,
    });

    expect(family).toMatchObject({
      id: familyId,
      name: "Detailed Family",
      headPatientId,
      headPatientName: "Head Patient",
      organizationId: clinicId,
      memberCount: 2,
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
        fullName: "Head Patient",
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        isHead: true,
      },
      {
        id: activeMemberId,
        fullName: "Active Member",
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        isHead: false,
      },
    ]);
  });

  test('get returns family detail stats and member financial fields', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: headPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Billing Head'
      }
    );
    const { id: memberPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Upcoming Member'
      }
    );
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Stats Family',
      headPatientId
    });
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: memberPatientId,
      familyId
    });

    const setup = await t.run(async (ctx) => {
      const member = await ctx.db
        .query('clinicMembers')
        .withIndex('by_user_and_clinic', (q) =>
          q.eq('userId', owner.userId).eq('clinicId', clinicId)
        )
        .unique();
      if (!member) {
        throw new Error('owner clinic member missing');
      }

      const dentistId = await ctx.db.insert('dentists', {
        memberId: member._id,
        color: '#2563eb',
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const branchId = await ctx.db.insert('branches', {
        clinicId,
        name: 'Main',
        code: 'MAIN',
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
      const future = Date.now() + 86_400_000;

      return { dentistId, branchId, future };
    });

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

  test("manageMembers reassigns patients across families and keeps head pointers coherent", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: originalHeadId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Original Source Head",
      },
    );
    const { id: sourceMemberId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Source Member",
      },
    );
    const { id: incomingHeadId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: "Incoming Target Head",
      },
    );

    const { familyId: sourceFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: "Source Family",
        headPatientId: originalHeadId,
      },
    );
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: sourceMemberId,
      familyId: sourceFamilyId,
    });

    const { familyId: targetFamilyId } = await owner.authed.mutation(
      api.families.create,
      {
        clinicId,
        name: "Target Family",
        headPatientId: incomingHeadId,
      },
    );

    const manageMembers = (
      familyFunctions as unknown as {
        manageMembers: typeof familyFunctions.update;
      }
    ).manageMembers;

    const result = await owner.authed.mutation(manageMembers, {
      clinicId,
      familyId: sourceFamilyId,
      memberPatientIds: [sourceMemberId, incomingHeadId],
      headPatientId: incomingHeadId,
    });

    const [sourceFamily, targetFamily, originalHead, incomingHead] =
      await Promise.all([
        owner.authed.query(familyFunctions.get, {
          clinicId,
          familyId: sourceFamilyId,
        }),
        owner.authed.query(familyFunctions.get, {
          clinicId,
          familyId: targetFamilyId,
        }),
        owner.authed.query(api.patients.get, {
          clinicId,
          currentTimestamp: Date.now(),
          patientId: originalHeadId,
        }),
        owner.authed.query(api.patients.get, {
          clinicId,
          currentTimestamp: Date.now(),
          patientId: incomingHeadId,
        }),
      ]);

    expect(result).toMatchObject(sourceFamily);
    expect(result.familyId).toBe(sourceFamilyId);
    expect(sourceFamily).toMatchObject({
      id: sourceFamilyId,
      headPatientId: incomingHeadId,
      headPatientName: "Incoming Target Head",
      memberCount: 2,
    });
    expect(sourceFamily.members).toMatchObject([
      {
        id: sourceMemberId,
        fullName: "Source Member",
        isHead: false,
      },
      {
        id: incomingHeadId,
        fullName: "Incoming Target Head",
        isHead: true,
      },
    ]);
    expect(targetFamily).toMatchObject({
      id: targetFamilyId,
      headPatientId: null,
      headPatientName: null,
      memberCount: 0,
      members: [],
    });
    expect(originalHead.familyId).toBeNull();
    expect(incomingHead.familyId).toBe(sourceFamilyId);
  });

  test('removeMember unlinks a patient and clears the head pointer when needed', async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { id: headPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Head To Remove'
      }
    );
    const { id: memberPatientId } = await owner.authed.mutation(
      api.patients.create,
      {
        clinicId,
        fullName: 'Remaining Member'
      }
    );
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: 'Removal Family',
      headPatientId
    });
    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: memberPatientId,
      familyId
    });

    const result = await owner.authed.mutation(familyFunctions.removeMember, {
      clinicId,
      familyId,
      patientId: headPatientId
    });
    const [family, removedHead] = await Promise.all([
      owner.authed.query(familyFunctions.get, {
        clinicId,
        familyId
      }),
      owner.authed.query(api.patients.get, {
        clinicId,
        currentTimestamp: Date.now(),
        patientId: headPatientId
      })
    ]);

    expect(result).toMatchObject({
      id: familyId,
      familyId,
      headPatientId: null,
      headPatientName: null,
      memberCount: 1
    });
    expect(family).toMatchObject({
      id: familyId,
      headPatientId: null,
      headPatientName: null,
      memberCount: 1
    });
    expect(family.members).toMatchObject([
      {
        id: memberPatientId,
        fullName: 'Remaining Member',
        isHead: false
      }
    ]);
    expect(removedHead.familyId).toBeNull();
  });
});
