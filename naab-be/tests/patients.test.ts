import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { ERROR_CODES } from "../convex/lib/errors";
import { PERMISSIONS } from "../convex/lib/rbac/constants";
import {
  bootstrapClinic,
  createAuthedUser,
  expectRejectedWithCode,
  getSystemRoleId,
  makeTest,
} from "./helpers";

type T = ReturnType<typeof makeTest>;
type Owner = Awaited<ReturnType<typeof bootstrapClinic>>["owner"];

const RAW_PATIENT_DEFAULTS = {
  balance: 0,
  totalInvoiced: 0,
  totalPaid: 0,
  totalUnpaid: 0,
  visitCount: 0,
};

const ZEROED_AGGREGATES = {
  balance: 0,
  totalInvoiced: 0,
  totalPaid: 0,
  totalUnpaid: 0,
  visitCount: 0,
};

const PAID_FILTER = JSON.stringify({
  kind: "group",
  op: "and",
  children: [
    { kind: "rule", field: "totalPaid", operator: "gte", value: 100 },
  ],
});

async function setup() {
  const t = makeTest();
  const { owner, clinicId } = await bootstrapClinic(t);
  return { t, owner, clinicId };
}

function makeRawPatientSeed(fullName: string, clinicId: string) {
  return {
    ...RAW_PATIENT_DEFAULTS,
    clinicId,
    fullName,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

async function bootstrapSecondClinic(
  t: T,
  email = "other-owner@example.com",
  name = "Other Owner",
) {
  const otherOwner = await createAuthedUser(t, { email, name });
  const other = await otherOwner.authed.mutation(api.clinics.create, {
    name: "Beta Clinic",
    slug: "beta-clinic",
  });
  return { otherOwner, ...other };
}

async function createPatientReadDentist(
  t: T,
  owner: Owner,
  clinicId: Id<"clinics">,
  email: string,
) {
  const user = await createAuthedUser(t, {
    email,
    name: email.split("@")[0] ?? "Dentist",
  });
  const roleId = await getSystemRoleId(t, "dentist");
  const { memberId, dentistId } = await t.run(async (ctx) => {
    await ctx.db.patch(user.userId, { activeClinicId: clinicId });
    const memberId = await ctx.db.insert("clinicMembers", {
      userId: user.userId,
      clinicId,
      roleId,
      status: "active",
      joinedAt: Date.now(),
    });
    const dentistId = await ctx.db.insert("dentists", {
      memberId,
      color: "#123456",
      commissionRate: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return { memberId, dentistId };
  });
  await owner.authed.mutation(api.memberPermissions.setMember, {
    clinicId,
    memberId,
    permissionNames: [PERMISSIONS.PATIENTS_READ],
  });
  return { user, dentistId };
}

async function insertPatientAccessState(t: T, clinicId: Id<"clinics">) {
  await t.run(async (ctx) =>
    ctx.db.insert("patientAccessStates", {
      clinicId,
      rebuiltAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
}

async function insertMainBranch(t: T, clinicId: Id<"clinics">) {
  return t.run(async (ctx) =>
    ctx.db.insert("branches", {
      clinicId,
      name: "Main",
      code: "MAIN",
      isMain: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
  );
}

async function seedPatientBalance(
  t: T,
  owner: Owner,
  clinicId: Id<"clinics">,
  patientId: Id<"patients">,
  amount: number,
) {
  await t.run(async (ctx) => {
    await ctx.db.insert("patientLedger", {
      clinicId,
      patientId,
      amount,
      balanceAfter: amount,
      type: "manual_adjustment",
      refType: "seed",
      refId: "seed",
      createdBy: owner.userId,
      createdAt: Date.now(),
    });
    await ctx.db.patch(patientId, { balance: amount });
  });
}

function listPatientIds(rows: { data: { id: Id<"patients"> }[] }) {
  return rows.data.map((row) => row.id);
}

describe("patients — create", () => {
  test("seeds patient with zeroed billing/visit aggregates", async () => {
    const { t, owner, clinicId } = await setup();
    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Ali Khan",
    });
    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient).toMatchObject(ZEROED_AGGREGATES);
    expect(patient?.lastVisitAt).toBeUndefined();
  });

  test("rejects a familyId that does not belong to the clinic", async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const { otherOwner, clinicId: otherClinicId } =
      await bootstrapSecondClinic(t);
    const { familyId: foreignFamilyId } = await otherOwner.authed.mutation(
      api.families.create,
      { clinicId: otherClinicId, name: "Other Family" },
    );

    await expectRejectedWithCode(
      a.owner.authed.mutation(api.patients.create, {
        clinicId: a.clinicId,
        fullName: "Ali Khan",
        familyId: foreignFamilyId,
      }),
      ERROR_CODES.FAMILY_NOT_FOUND,
    );
  });
});

describe("patients — get / list", () => {
  test("list applies serialized advanced filters against live patient totals", async () => {
    const { t, owner, clinicId } = await setup();
    const lowBalance = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Low Balance",
    });
    const highBalance = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "High Balance",
    });

    await t.run(async (ctx) => {
      const now = Date.now();
      await ctx.db.patch(lowBalance.id, {
        totalPaid: 20,
        totalUnpaid: 0,
        totalInvoiced: 20,
        updatedAt: now,
      });
      await ctx.db.patch(highBalance.id, {
        totalPaid: 250,
        totalUnpaid: 25,
        totalInvoiced: 275,
        updatedAt: now,
      });
    });

    const patients = await owner.authed.query(api.patients.list, {
      clinicId,
      currentTimestamp: Date.now(),
      filter: PAID_FILTER,
    });
    expect(listPatientIds(patients)).toEqual([highBalance.id]);
  });

  test("get rejects a patient from a different clinic with PATIENT_NOT_FOUND", async () => {
    const t = makeTest();
    const a = await bootstrapClinic(t);
    const { otherOwner, clinicId: otherClinicId } =
      await bootstrapSecondClinic(t);
    const foreignPatient = await otherOwner.authed.mutation(
      api.patients.create,
      { clinicId: otherClinicId, fullName: "Foreign Patient" },
    );

    await expectRejectedWithCode(
      a.owner.authed.query(api.patients.get, {
        clinicId: a.clinicId,
        currentTimestamp: Date.now(),
        patientId: foreignPatient.id,
      }),
      ERROR_CODES.PATIENT_NOT_FOUND,
    );
  });

  test("restricted patient list uses maintained dentist access rows", async () => {
    const { t, owner, clinicId } = await setup();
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
    const branchId = await insertMainBranch(t, clinicId);
    await insertPatientAccessState(t, clinicId);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Restricted Visible",
    });

    let visible = await primary.user.authed.query(api.patients.list, {
      clinicId,
    });
    expect(listPatientIds(visible)).not.toContain(patient.id);

    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId: patient.id,
      dentistId: primary.dentistId,
      branchId,
    });

    visible = await primary.user.authed.query(api.patients.list, { clinicId });
    expect(listPatientIds(visible)).toContain(patient.id);

    await owner.authed.mutation(api.visits.update, {
      clinicId,
      visitId,
      dentistId: other.dentistId,
    });

    visible = await primary.user.authed.query(api.patients.list, { clinicId });
    expect(listPatientIds(visible)).not.toContain(patient.id);
  });

  test("primary dentist patient access is maintained after rebuild state exists", async () => {
    const { t, owner, clinicId } = await setup();
    const dentist = await createPatientReadDentist(
      t,
      owner,
      clinicId,
      "patient-access-primary-dentist@example.com",
    );
    await insertPatientAccessState(t, clinicId);
    const patient = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Primary Dentist Patient",
      primaryDentistId: dentist.dentistId,
    });

    const visible = await dentist.user.authed.query(api.patients.list, {
      clinicId,
    });
    expect(listPatientIds(visible)).toContain(patient.id);
  });
});

describe("patients — update", () => {
  test("clears gender when explicitly set to null", async () => {
    const { t, owner, clinicId } = await setup();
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
    const { t, owner, clinicId } = await setup();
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
    expect(patient).toMatchObject({ fullName: "Ahmad Khan", familyId });
  });

  test("moving a patient to a new family relinks them", async () => {
    const { t, owner, clinicId } = await setup();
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
    const { t, owner, clinicId } = await setup();
    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Refund Patient",
    });
    await seedPatientBalance(t, owner, clinicId, created.id, 200);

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
    expect(refundEntry).toMatchObject({ amount: -75, balanceAfter: 125 });
  });

  test("allows invoice refund permission without patient update permission", async () => {
    const { t, owner, clinicId } = await setup();
    const staff = await createAuthedUser(t, {
      email: "refund-clerk@example.com",
      name: "Refund Clerk",
    });
    const roleId = await getSystemRoleId(t, "receptionist");
    const memberId = await t.run(async (ctx) => {
      await ctx.db.patch(staff.userId, { activeClinicId: clinicId });
      return await ctx.db.insert("clinicMembers", {
        userId: staff.userId,
        clinicId,
        roleId,
        status: "active",
        joinedAt: Date.now(),
      });
    });
    await owner.authed.mutation(api.memberPermissions.setMember, {
      clinicId,
      memberId,
      permissionNames: [
        PERMISSIONS.PATIENTS_READ_ALL,
        PERMISSIONS.OTHER_INVOICES_UPDATE,
      ],
    });

    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Invoice Refund Clerk Patient",
    });
    await seedPatientBalance(t, owner, clinicId, created.id, 100);

    const refunded = await staff.authed.mutation(api.patients.refundBalance, {
      clinicId,
      patientId: created.id,
      amount: 25,
    });
    expect(refunded.availableBalance).toBe(75);
  });

  test("rejects a refund greater than the available balance", async () => {
    const { t, owner, clinicId } = await setup();
    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Refund Limit Patient",
    });
    await seedPatientBalance(t, owner, clinicId, created.id, 40);

    await expectRejectedWithCode(
      owner.authed.mutation(api.patients.refundBalance, {
        clinicId,
        patientId: created.id,
        amount: 50,
      }),
      ERROR_CODES.BALANCE_WOULD_GO_NEGATIVE,
    );

    const patient = await t.run(async (ctx) => await ctx.db.get(created.id));
    expect(patient?.balance).toBe(40);
  });
});

describe("patientAllergies — assign / unassign", () => {
  test("assigning the same allergy twice rejects with ALLERGY_ALREADY_ASSIGNED", async () => {
    const { owner, clinicId } = await setup();
    const created = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "A B",
    });
    const allergy = await owner.authed.mutation(api.allergies.create, {
      clinicId,
      dangerLevel: "normal",
      name: "Latex",
    });
    const assignArgs = {
      clinicId,
      patientId: created.id,
      allergyId: allergy.id,
    };
    await owner.authed.mutation(api.patientAllergies.assign, assignArgs);

    await expectRejectedWithCode(
      owner.authed.mutation(api.patientAllergies.assign, assignArgs),
      ERROR_CODES.ALLERGY_ALREADY_ASSIGNED,
    );
  });

  test("reassigning after unassign reuses the existing soft-deleted row", async () => {
    const { t, owner, clinicId } = await setup();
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
    expect(row?.deletedAt).toBeFalsy();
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
      { name: "Beta Allergy Clinic", slug: "beta-allergy-clinic" },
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

    await expectRejectedWithCode(
      a.owner.authed.mutation(api.patientAllergies.unassign, {
        clinicId: a.clinicId,
        patientId: foreign.patientId,
        allergyId: foreign.allergyId,
      }),
      ERROR_CODES.PATIENT_NOT_FOUND,
    );

    const row = await t.run(
      async (ctx) => await ctx.db.get(foreign.patientAllergyId),
    );
    expect(row?.deletedAt).toBeFalsy();
  });
});
