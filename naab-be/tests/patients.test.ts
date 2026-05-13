import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { ERROR_CODES } from "../convex/lib/errors";
import { PERMISSIONS } from "../convex/lib/rbac/constants";
import {
  bootstrapClinic,
  createAuthedUser,
  expectAppErrorCode,
  makeTest,
} from "./helpers";

const RAW_PATIENT_DEFAULTS = {
  balance: 0,
  totalInvoiced: 0,
  totalPaid: 0,
  totalUnpaid: 0,
  visitCount: 0,
};

function makeRawPatientSeed(fullName: string, clinicId: string) {
  return {
    ...RAW_PATIENT_DEFAULTS,
    clinicId,
    fullName,
    linkCode: `TEST-${Math.random().toString(36).slice(2, 10)}`,
    linkToken: `token-${Math.random().toString(36).slice(2)}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

async function createPatientReadDentist(
  t: ReturnType<typeof makeTest>,
  owner: Awaited<ReturnType<typeof bootstrapClinic>>["owner"],
  clinicId: Id<"clinics">,
  email: string,
) {
  const user = await createAuthedUser(t, {
    email,
    name: email.split("@")[0] ?? "Dentist",
  });
  const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
    clinicId,
    name: `pr-${Math.random().toString(36).slice(2, 8)}`,
    permissionNames: [PERMISSIONS.PATIENTS_READ],
  });
  const dentistId = await t.run(async (ctx) => {
    await ctx.db.patch(user.userId, { activeClinicId: clinicId });
    const memberId = await ctx.db.insert("clinicMembers", {
      userId: user.userId,
      clinicId,
      roleId,
      status: "active",
      joinedAt: Date.now(),
    });

    return await ctx.db.insert("dentists", {
      memberId,
      color: "#123456",
      commissionRate: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  });

  return { user, dentistId };
}

describe("patients — create", () => {
  test("seeds patient with zeroed billing/visit aggregates", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Ali Khan",
    });

    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient?.balance).toBe(0);
    expect(patient?.totalInvoiced).toBe(0);
    expect(patient?.totalPaid).toBe(0);
    expect(patient?.totalUnpaid).toBe(0);
    expect(patient?.visitCount).toBe(0);
    expect(patient?.lastVisitAt).toBeUndefined();
    expect(patient?.linkCode.length).toBeGreaterThan(0);
    expect(patient?.linkToken.length).toBeGreaterThan(0);
  });

  test("rejects a familyId that does not belong to the clinic", async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: "other-owner@example.com",
      name: "Other Owner",
    });
    const other = await otherOwner.authed.mutation(api.clinics.create, {
      name: "Beta Clinic",
      slug: "beta-clinic",
    });
    const { familyId: foreignFamilyId } = await otherOwner.authed.mutation(
      api.families.create,
      {
        clinicId: other.clinicId,
        name: "Other Family",
      },
    );

    try {
      await a.owner.authed.mutation(api.patients.create, {
        clinicId: a.clinicId,
        fullName: "Ali Khan",
        familyId: foreignFamilyId,
      });
      throw new Error("expected cross-clinic family to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.FAMILY_NOT_FOUND);
    }
  });
});

describe("patients — get / list", () => {
  test("list excludes soft-deleted patients", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const keep = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Keep Me",
    });
    const drop = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Drop Me",
    });
    await owner.authed.mutation(api.patients.remove, {
      clinicId,
      patientId: drop.id,
    });

    const patients = await owner.authed.query(api.patients.list, {
      clinicId,
      currentTimestamp: Date.now(),
    });
    expect(patients.data.map((p) => p.id)).toEqual([keep.id]);
  });

  test("list applies serialized advanced filters against live patient totals", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const lowBalance = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Low Balance",
    });
    const highBalance = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "High Balance",
    });

    await t.run(async (ctx) => {
      await ctx.db.patch(lowBalance.id, {
        totalPaid: 20,
        totalUnpaid: 0,
        totalInvoiced: 20,
        updatedAt: Date.now(),
      });
      await ctx.db.patch(highBalance.id, {
        totalPaid: 250,
        totalUnpaid: 25,
        totalInvoiced: 275,
        updatedAt: Date.now(),
      });
    });

    const filter = JSON.stringify({
      kind: "group",
      op: "and",
      children: [
        {
          kind: "rule",
          field: "isActive",
          operator: "eq",
          value: true,
        },
        {
          kind: "rule",
          field: "totalPaid",
          operator: "gte",
          value: 100,
        },
      ],
    });

    const patients = await owner.authed.query(api.patients.list, {
      clinicId,
      currentTimestamp: Date.now(),
      filter,
    });

    expect(patients.data.map((patient) => patient.id)).toEqual([
      highBalance.id,
    ]);
  });

  test("get rejects a patient from a different clinic with PATIENT_NOT_FOUND", async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: "other-owner@example.com",
      name: "Other Owner",
    });
    const other = await otherOwner.authed.mutation(api.clinics.create, {
      name: "Beta Clinic",
      slug: "beta-clinic",
    });
    const foreignPatient = await otherOwner.authed.mutation(
      api.patients.create,
      {
        clinicId: other.clinicId,
        fullName: "Foreign Patient",
      },
    );

    try {
      await a.owner.authed.query(api.patients.get, {
        clinicId: a.clinicId,
        currentTimestamp: Date.now(),
        patientId: foreignPatient.id,
      });
      throw new Error("expected cross-clinic patient to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test("get rejects a soft-deleted patient with PATIENT_NOT_FOUND", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Soft Deleted",
    });
    await owner.authed.mutation(api.patients.remove, {
      clinicId,
      patientId: created.id,
    });

    try {
      await owner.authed.query(api.patients.get, {
        clinicId,
        currentTimestamp: Date.now(),
        patientId: created.id,
      });
      throw new Error("expected deleted patient to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }
  });

  test("restricted patient list uses maintained dentist access rows", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const primary = await createPatientReadDentist(
      t,
      owner,
      clinicId,
      "patient-access-primary@example.com",
    );
    const other = await createPatientReadDentist(
      t,
      owner,
      clinicId,
      "patient-access-other@example.com",
    );
    const branchId = await t.run(async (ctx) =>
      ctx.db.insert("branches", {
        clinicId,
        name: "Main",
        code: "MAIN",
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );
    await t.run(async (ctx) =>
      ctx.db.insert("patientAccessStates", {
        clinicId,
        rebuiltAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Restricted Visible",
    });

    let visible = await primary.user.authed.query(api.patients.list, {
      clinicId,
    });
    expect(visible.data.map((row) => row.id)).not.toContain(patient.id);

    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId: patient.id,
      dentistId: primary.dentistId,
      branchId,
    });

    visible = await primary.user.authed.query(api.patients.list, { clinicId });
    expect(visible.data.map((row) => row.id)).toContain(patient.id);

    await owner.authed.mutation(api.visits.update, {
      clinicId,
      visitId,
      dentistId: other.dentistId,
    });

    visible = await primary.user.authed.query(api.patients.list, { clinicId });
    expect(visible.data.map((row) => row.id)).not.toContain(patient.id);
  });

  test("primary dentist patient access is maintained after rebuild state exists", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentist = await createPatientReadDentist(
      t,
      owner,
      clinicId,
      "patient-access-primary-dentist@example.com",
    );
    await t.run(async (ctx) =>
      ctx.db.insert("patientAccessStates", {
        clinicId,
        rebuiltAt: Date.now(),
        updatedAt: Date.now(),
      }),
    );
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Primary Dentist Patient",
      primaryDentistId: dentist.dentistId,
    });

    const visible = await dentist.user.authed.query(api.patients.list, {
      clinicId,
    });

    expect(visible.data.map((row) => row.id)).toContain(patient.id);
  });
});

describe("patients — update", () => {
  test("clears gender when explicitly set to null", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Ali Khan",
      gender: "male",
    });

    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: created.id,
      gender: null,
    });

    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient?.gender).toBeUndefined();
  });

  test("updating without family arguments leaves the family link intact", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: "Khan Family",
    });
    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Ali Khan",
      familyId,
    });

    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: created.id,
      fullName: "Ahmad Khan",
    });

    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient?.fullName).toBe("Ahmad Khan");
    expect(patient?.familyId).toBe(familyId);
  });

  test("moving a patient to a new family relinks them", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const { familyId: oldFamilyId } = await owner.authed.mutation(
      api.families.create,
      { clinicId, name: "Old" },
    );
    const { familyId: newFamilyId } = await owner.authed.mutation(
      api.families.create,
      { clinicId, name: "New" },
    );
    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Ali Khan",
      familyId: oldFamilyId,
    });

    await owner.authed.mutation(api.patients.update, {
      clinicId,
      patientId: created.id,
      familyId: newFamilyId,
    });

    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient?.familyId).toBe(newFamilyId);
  });
});

describe("patients — refund balance", () => {
  test("refunds part of a positive patient balance", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Refund Patient",
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("patientLedger", {
        clinicId,
        patientId: created.id,
        amount: 200,
        balanceAfter: 200,
        type: "manual_adjustment",
        refType: "seed",
        refId: "seed",
        createdBy: owner.userId,
        createdAt: Date.now(),
      });
      await ctx.db.patch(created.id, { balance: 200 });
    });

    const refunded = await owner.authed.mutation(api.patients.refundBalance, {
      clinicId,
      patientId: created.id,
      amount: 75,
    });

    const snapshot = await t.run(async (ctx) => ({
      patient: await ctx.db.get(created.id),
      ledger: await ctx.db
        .query("patientLedger")
        .withIndex("by_patient", (q) => q.eq("patientId", created.id))
        .collect(),
    }));

    expect(refunded.availableBalance).toBe(125);
    expect(snapshot.patient?.balance).toBe(125);
    const refundEntry = snapshot.ledger.find(
      (entry) => entry.refType === "patient_balance_refund",
    );
    expect(refundEntry?.amount).toBe(-75);
    expect(refundEntry?.balanceAfter).toBe(125);
  });

  test("allows invoice refund permission without patient update permission", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const staff = await createAuthedUser(t, {
      email: "refund-clerk@example.com",
      name: "Refund Clerk",
    });
    const { roleId } = await owner.authed.mutation(api.roles.createCustom, {
      clinicId,
      name: "refund clerk",
      permissionNames: [
        PERMISSIONS.PATIENTS_READ_ALL,
        PERMISSIONS.OTHER_INVOICES_UPDATE,
      ],
    });

    await t.run(async (ctx) => {
      await ctx.db.patch(staff.userId, { activeClinicId: clinicId });
      await ctx.db.insert("clinicMembers", {
        userId: staff.userId,
        clinicId,
        roleId,
        status: "active",
        joinedAt: Date.now(),
      });
    });

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Invoice Refund Clerk Patient",
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("patientLedger", {
        clinicId,
        patientId: created.id,
        amount: 100,
        balanceAfter: 100,
        type: "manual_adjustment",
        refType: "seed",
        refId: "seed",
        createdBy: owner.userId,
        createdAt: Date.now(),
      });
      await ctx.db.patch(created.id, { balance: 100 });
    });

    const refunded = await staff.authed.mutation(api.patients.refundBalance, {
      clinicId,
      patientId: created.id,
      amount: 25,
    });

    expect(refunded.availableBalance).toBe(75);
  });

  test("rejects a refund greater than the available balance", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Refund Limit Patient",
    });

    await t.run(async (ctx) => {
      await ctx.db.insert("patientLedger", {
        clinicId,
        patientId: created.id,
        amount: 40,
        balanceAfter: 40,
        type: "manual_adjustment",
        refType: "seed",
        refId: "seed",
        createdBy: owner.userId,
        createdAt: Date.now(),
      });
      await ctx.db.patch(created.id, { balance: 40 });
    });

    try {
      await owner.authed.mutation(api.patients.refundBalance, {
        clinicId,
        patientId: created.id,
        amount: 50,
      });
      throw new Error("expected refund above balance to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE);
    }

    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient?.balance).toBe(40);
  });
});

describe("patients — remove (cascade)", () => {
  test("soft-deletes the patient and cascades to visits, plans, prescriptions, attachments, allergies", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const setup = await t.run(async (ctx) => {
      const member = await ctx.db
        .query("clinicMembers")
        .withIndex("by_user_and_clinic", (q) =>
          q.eq("userId", owner.userId).eq("clinicId", clinicId),
        )
        .unique();
      if (!member) {
        throw new Error("owner member missing");
      }
      const dentistId = await ctx.db.insert("dentists", {
        memberId: member._id,
        color: "#abcdef",
        commissionRate: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      const branchId = await ctx.db.insert("branches", {
        clinicId,
        name: "Main",
        code: "MAIN",
        isMain: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      return { dentistId, branchId };
    });

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Cascade Patient",
    });
    const patientId = created.id;
    const allergy = await owner.authed.mutation(api.allergies.create, {
      clinicId,
      dangerLevel: "danger",
      name: "Penicillin",
    });
    await owner.authed.mutation(api.patientAllergies.assign, {
      clinicId,
      patientId,
      allergyId: allergy.id,
    });
    const { treatmentPlanId } = await owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId,
        patientId,
        dentistId: setup.dentistId,
      },
    );
    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId,
    });
    const { prescriptionId } = await owner.authed.mutation(
      api.prescriptions.create,
      {
        clinicId,
        patientId,
        dentistId: setup.dentistId,
        medications: [{ name: "Ibuprofen" }],
      },
    );

    await owner.authed.mutation(api.patients.remove, { clinicId, patientId });

    const snapshot = await t.run(async (ctx) => ({
      patient: await ctx.db.get(patientId),
      plan: await ctx.db.get(treatmentPlanId),
      visit: await ctx.db.get(visitId),
      prescription: await ctx.db.get(prescriptionId),
      patientAllergies: await ctx.db
        .query("patientAllergies")
        .withIndex("by_patient", (q) => q.eq("patientId", patientId))
        .collect(),
    }));

    expect(snapshot.patient?.deletedAt).toBeTypeOf("number");
    expect(snapshot.plan?.deletedAt).toBeTypeOf("number");
    expect(snapshot.visit?.deletedAt).toBeTypeOf("number");
    expect(snapshot.prescription?.deletedAt).toBeTypeOf("number");
    expect(snapshot.patientAllergies[0]?.deletedAt).toBeTypeOf("number");
  });

  test("clears the family head pointer when the head patient is removed", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Head Patient",
    });
    const { familyId } = await owner.authed.mutation(api.families.create, {
      clinicId,
      name: "Khan Family",
      headPatientId: created.id,
    });

    await owner.authed.mutation(api.patients.remove, {
      clinicId,
      patientId: created.id,
    });

    const family = await t.run(async (ctx) => await ctx.db.get(familyId));
    expect(family?.headPatientId).toBeUndefined();
  });
});

describe("patientAllergies — assign / unassign", () => {
  test("assigning the same allergy twice rejects with ALLERGY_ALREADY_ASSIGNED", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "A B",
    });
    const firstAllergy = await owner.authed.mutation(api.allergies.create, {
      clinicId,
      dangerLevel: "normal",
      name: "Latex",
    });
    await owner.authed.mutation(api.patientAllergies.assign, {
      clinicId,
      patientId: created.id,
      allergyId: firstAllergy.id,
    });

    try {
      await owner.authed.mutation(api.patientAllergies.assign, {
        clinicId,
        patientId: created.id,
        allergyId: firstAllergy.id,
      });
      throw new Error("expected duplicate assignment to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.ALLERGY_ALREADY_ASSIGNED);
    }
  });

  test("reassigning after unassign reuses the existing soft-deleted row", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "A B",
    });
    const allergy = await owner.authed.mutation(api.allergies.create, {
      clinicId,
      dangerLevel: "normal",
      name: "Latex",
    });
    const first = await owner.authed.mutation(api.patientAllergies.assign, {
      clinicId,
      patientId: created.id,
      allergyId: allergy.id,
      notes: "mild",
    });
    await owner.authed.mutation(api.patientAllergies.unassign, {
      clinicId,
      patientId: created.id,
      allergyId: allergy.id,
    });
    const second = await owner.authed.mutation(api.patientAllergies.assign, {
      clinicId,
      patientId: created.id,
      allergyId: allergy.id,
      notes: "severe",
    });

    expect(second.patientAllergyId).toBe(first.patientAllergyId);
    const row = await t.run(
      async (ctx) => await ctx.db.get(second.patientAllergyId),
    );
    expect(row?.deletedAt).toBeUndefined();
    expect(row?.notes).toBe("severe");
  });

  test("unassign rejects a patient/allergy pair from a different clinic", async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const otherOwner = await createAuthedUser(t, {
      email: "other-allergy-owner@example.com",
      name: "Other Allergy Owner",
    });
    const { clinicId: otherClinicId } = await otherOwner.authed.mutation(
      api.clinics.create,
      {
        name: "Beta Allergy Clinic",
        slug: "beta-allergy-clinic",
      },
    );
    const foreign = await t.run(async (ctx) => {
      const patientId = await ctx.db.insert(
        "patients",
        makeRawPatientSeed("Foreign Patient", otherClinicId),
      );
      const allergyId = await ctx.db.insert("allergies", {
        clinicId: otherClinicId,
        name: "Foreign Allergy",
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      const patientAllergyId = await ctx.db.insert("patientAllergies", {
        clinicId: otherClinicId,
        patientId,
        allergyId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      return { patientId, allergyId, patientAllergyId };
    });

    try {
      await a.owner.authed.mutation(api.patientAllergies.unassign, {
        clinicId: a.clinicId,
        patientId: foreign.patientId,
        allergyId: foreign.allergyId,
      });
      throw new Error("expected cross-clinic allergy unassign to be rejected");
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.PATIENT_NOT_FOUND);
    }

    const row = await t.run(
      async (ctx) => await ctx.db.get(foreign.patientAllergyId),
    );
    expect(row?.deletedAt).toBeUndefined();
  });
});
