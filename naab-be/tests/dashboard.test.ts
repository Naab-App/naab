import { describe, expect, test } from "vitest";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { PERMISSIONS } from "../convex/lib/rbac/constants";
import { bootstrapClinic, createAuthedUser, makeTest } from "./helpers";

type TestRunCtx = Parameters<
  Parameters<ReturnType<typeof makeTest>["run"]>[0]
>[0];

async function addDashboardDentistMember(
  t: ReturnType<typeof makeTest>,
  clinicId: Id<"clinics">,
  options: { email: string; commissionRate: number },
) {
  const user = await createAuthedUser(t, {
    email: options.email,
    name: options.email,
  });

  const dentistId = await t.run(async (ctx) => {
    const role = await ctx.db
      .query("roles")
      .withIndex("by_name_and_clinic", (q) =>
        q.eq("name", "dentist").eq("clinicId", null),
      )
      .unique();
    if (!role) {
      throw new Error("dentist role missing");
    }

    const memberId = await ctx.db.insert("clinicMembers", {
      userId: user.userId,
      clinicId,
      roleId: role._id,
      status: "active",
      joinedAt: Date.now(),
    });
    await ctx.db.patch(user.userId, { activeClinicId: clinicId });

    return await ctx.db.insert("dentists", {
      memberId,
      color: "#336699",
      commissionRate: options.commissionRate,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  });

  return { user, dentistId };
}

async function getFirstBranchId(
  t: ReturnType<typeof makeTest>,
  clinicId: Id<"clinics">,
): Promise<Id<"branches">> {
  return await t.run(async (ctx) => {
    const branch = await ctx.db
      .query("branches")
      .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
      .first();
    if (!branch) {
      throw new Error("branch missing");
    }
    return branch._id;
  });
}

async function createPaidDashboardInvoice(args: {
  owner: Awaited<ReturnType<typeof bootstrapClinic>>["owner"];
  clinicId: Id<"clinics">;
  branchId: Id<"branches">;
  dentistId: Id<"dentists">;
  total: number;
  paid: number;
}) {
  const { id: patientId } = await args.owner.authed.mutation(
    api.patients.create,
    {
      clinicId: args.clinicId,
      fullName: "Dashboard Money Patient",
    },
  );
  const { visitId } = await args.owner.authed.mutation(api.visits.create, {
    clinicId: args.clinicId,
    patientId,
    dentistId: args.dentistId,
    branchId: args.branchId,
  });
  const { treatmentId } = await args.owner.authed.mutation(
    api.treatments.create,
    {
      clinicId: args.clinicId,
      name: "Dashboard Money Treatment",
      price: args.total,
    },
  );
  await args.owner.authed.mutation(api.visits.addToothTreatment, {
    clinicId: args.clinicId,
    visitId,
    treatmentId,
    toothNumber: 11,
  });
  const { invoiceId } = await args.owner.authed.mutation(api.invoices.create, {
    clinicId: args.clinicId,
    visitId,
  });
  await args.owner.authed.mutation(api.payments.create, {
    clinicId: args.clinicId,
    invoiceId,
    paidByPatientId: patientId,
    amount: args.paid,
    method: "cash",
  });
}

describe("dashboard KPI stats", () => {
  test("uses commission rate as a percentage for monetary totals", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "KPI Patient",
    });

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
      const dentist = await ctx.db
        .query("dentists")
        .withIndex("by_member", (q) => q.eq("memberId", member._id))
        .unique();
      if (!dentist) {
        throw new Error("owner dentist missing");
      }
      const branch = await ctx.db
        .query("branches")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
        .first();
      if (!branch) {
        throw new Error("branch missing");
      }
      return { branchId: branch._id, dentistId: dentist._id };
    });

    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId,
      dentistId: setup.dentistId,
      branchId: setup.branchId,
    });
    const { treatmentId } = await owner.authed.mutation(api.treatments.create, {
      clinicId,
      name: "KPI Treatment",
      price: 100,
    });
    await owner.authed.mutation(api.visits.addToothTreatment, {
      clinicId,
      visitId,
      treatmentId,
      toothNumber: 11,
    });
    const { invoiceId } = await owner.authed.mutation(api.invoices.create, {
      clinicId,
      visitId,
    });
    await owner.authed.mutation(api.payments.create, {
      clinicId,
      invoiceId,
      paidByPatientId: patientId,
      amount: 60,
      method: "cash",
    });

    const result = await owner.authed.query(api.dashboard.getKpiStats, {});

    expect(result.revenue.total).toBe(60);
    expect(result.outstandingInvoices.total).toBe(40);
  });
});

describe("dashboard money stats", () => {
  test("uses dentist commission rate as a percentage for sales stats", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentist = await addDashboardDentistMember(t, clinicId, {
      email: "dashboard-sales-dentist@example.com",
      commissionRate: 20,
    });
    const branchId = await getFirstBranchId(t, clinicId);
    await createPaidDashboardInvoice({
      owner,
      clinicId,
      branchId,
      dentistId: dentist.dentistId,
      total: 100,
      paid: 60,
    });

    const result = await dentist.user.authed.query(
      api.dashboard.getSalesStats,
      {
        referenceTimestamp: Date.now(),
        timezoneOffsetMinutes: 0,
      },
    );

    expect(result.totalSales).toBe(12);
    expect(result.totalUnpaid).toBe(8);
    expect(result.totalPayments).toBe(1);
  });

  test("uses dentist commission rate as a percentage for cash flow", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentist = await addDashboardDentistMember(t, clinicId, {
      email: "dashboard-cash-flow-dentist@example.com",
      commissionRate: 20,
    });
    const branchId = await getFirstBranchId(t, clinicId);
    await createPaidDashboardInvoice({
      owner,
      clinicId,
      branchId,
      dentistId: dentist.dentistId,
      total: 100,
      paid: 60,
    });

    const result = await dentist.user.authed.query(api.dashboard.getCashFlow, {
      period: "weekly",
      referenceTimestamp: Date.now(),
    });

    expect(result.total).toBe(12);
    expect(result.data.some((bucket) => bucket.amount === 12)).toBe(true);
  });

  test("uses rebuilt financial aggregates for sales and cash flow", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentist = await addDashboardDentistMember(t, clinicId, {
      email: "dashboard-aggregate-dentist@example.com",
      commissionRate: 20,
    });
    const branchId = await getFirstBranchId(t, clinicId);
    await createPaidDashboardInvoice({
      owner,
      clinicId,
      branchId,
      dentistId: dentist.dentistId,
      total: 100,
      paid: 60,
    });

    await t.mutation(internal.internal.financialAggregates.rebuildClinic, {
      clinicId,
    });

    const sales = await dentist.user.authed.query(api.dashboard.getSalesStats, {
      referenceTimestamp: Date.now(),
      timezoneOffsetMinutes: 0,
    });
    const cashFlow = await dentist.user.authed.query(
      api.dashboard.getCashFlow,
      {
        period: "weekly",
        referenceTimestamp: Date.now(),
      },
    );

    expect(sales.totalSales).toBe(12);
    expect(sales.totalUnpaid).toBe(8);
    expect(sales.totalPayments).toBe(1);
    expect(cashFlow.total).toBe(12);
    expect(cashFlow.data.some((bucket) => bucket.amount === 12)).toBe(true);
  });
});

describe("dashboard - popular treatments", () => {
  test("returns popular treatments for the current user's dentist only", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);

    const setup = await t.run(async (ctx) => {
      const now = Date.now();
      const ownerMember = await ctx.db
        .query("clinicMembers")
        .withIndex("by_user_and_clinic", (q) =>
          q.eq("userId", owner.userId).eq("clinicId", clinicId),
        )
        .unique();
      if (!ownerMember) {
        throw new Error("owner member missing");
      }

      const ownerDentist = await ctx.db
        .query("dentists")
        .withIndex("by_member", (q) => q.eq("memberId", ownerMember._id))
        .unique();
      if (!ownerDentist) {
        throw new Error("owner dentist missing");
      }

      const branch = await ctx.db
        .query("branches")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
        .first();
      if (!branch) {
        throw new Error("branch missing");
      }

      const otherUserId = await ctx.db.insert("users", {
        email: "other-dentist@example.com",
        name: "Other Dentist",
        emailVerificationTime: now,
        activeClinicId: clinicId,
      });
      const otherMemberId = await ctx.db.insert("clinicMembers", {
        userId: otherUserId,
        clinicId,
        roleId: ownerMember.roleId,
        status: "active",
        joinedAt: now,
      });
      const otherDentistId = await ctx.db.insert("dentists", {
        memberId: otherMemberId,
        color: "#00aa00",
        commissionRate: 0,
        createdAt: now,
        updatedAt: now,
      });

      const patientId = await ctx.db.insert("patients", {
        clinicId,
        fullName: "Patient One",
        linkCode: "DASH-P1",
        linkToken: "dash-token-p1",
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: now,
        updatedAt: now,
      });
      const cleaningId = await insertTreatment(ctx, clinicId, "Cleaning", now);
      const fillingId = await insertTreatment(ctx, clinicId, "Filling", now);
      const whiteningId = await insertTreatment(
        ctx,
        clinicId,
        "Whitening",
        now,
      );

      const ownerScheduledVisitId = await insertPopularTreatmentVisit(ctx, {
        clinicId,
        patientId,
        dentistId: ownerDentist._id,
        branchId: branch._id,
        status: "scheduled",
        at: now,
      });
      await insertLine(ctx, clinicId, ownerScheduledVisitId, cleaningId, now);
      await insertLine(ctx, clinicId, ownerScheduledVisitId, fillingId, now);

      const ownerCompletedVisitId = await insertPopularTreatmentVisit(ctx, {
        clinicId,
        patientId,
        dentistId: ownerDentist._id,
        branchId: branch._id,
        status: "completed",
        at: now,
      });
      await insertLine(ctx, clinicId, ownerCompletedVisitId, cleaningId, now);

      const ignoredCancelledVisitId = await insertPopularTreatmentVisit(ctx, {
        clinicId,
        patientId,
        dentistId: ownerDentist._id,
        branchId: branch._id,
        status: "cancelled",
        at: now,
      });
      await insertLine(
        ctx,
        clinicId,
        ignoredCancelledVisitId,
        whiteningId,
        now,
      );

      const ignoredDeletedVisitId = await insertPopularTreatmentVisit(ctx, {
        clinicId,
        patientId,
        dentistId: ownerDentist._id,
        branchId: branch._id,
        status: "scheduled",
        deletedAt: now,
        at: now,
      });
      await insertLine(ctx, clinicId, ignoredDeletedVisitId, whiteningId, now);

      const otherDentistVisitId = await insertPopularTreatmentVisit(ctx, {
        clinicId,
        patientId,
        dentistId: otherDentistId,
        branchId: branch._id,
        status: "scheduled",
        at: now,
      });
      await insertLine(ctx, clinicId, otherDentistVisitId, whiteningId, now);

      return { otherUserId };
    });

    const ownerResult = await owner.authed.query(
      api.dashboard.getPopularTreatments,
      {},
    );
    expect(ownerResult.data).toEqual([
      { title: "Cleaning", count: 2 },
      { title: "Filling", count: 1 },
    ]);

    const otherAuthed = t.withIdentity({
      subject: setup.otherUserId,
      tokenIdentifier: `token|${setup.otherUserId}`,
    });
    const otherResult = await otherAuthed.query(
      api.dashboard.getPopularTreatments,
      {},
    );
    expect(otherResult.data).toEqual([{ title: "Whitening", count: 1 }]);
  });
});

describe("dashboard information permission", () => {
  test("hides low stock and popular treatments when dashboard read is revoked", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const dentist = await addDashboardDentistMember(t, clinicId, {
      email: "dashboard-permission-dentist@example.com",
      commissionRate: 0,
    });

    const memberId = await t.run(async (ctx) => {
      const now = Date.now();
      const member = await ctx.db
        .query("clinicMembers")
        .withIndex("by_user_and_clinic", (q) =>
          q.eq("userId", dentist.user.userId).eq("clinicId", clinicId),
        )
        .unique();
      if (!member) {
        throw new Error("dentist member missing");
      }
      const branch = await ctx.db
        .query("branches")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
        .first();
      if (!branch) {
        throw new Error("branch missing");
      }

      const patientId = await ctx.db.insert("patients", {
        clinicId,
        fullName: "Dashboard Permission Patient",
        linkCode: "DASH-PERM",
        linkToken: "dash-permission-token",
        balance: 0,
        totalInvoiced: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        visitCount: 0,
        createdAt: now,
        updatedAt: now,
      });
      const treatmentId = await insertTreatment(
        ctx,
        clinicId,
        "Permission Treatment",
        now,
      );
      const visitId = await insertPopularTreatmentVisit(ctx, {
        clinicId,
        patientId,
        dentistId: dentist.dentistId,
        branchId: branch._id,
        status: "completed",
        at: now,
      });
      await insertLine(ctx, clinicId, visitId, treatmentId, now);

      const stockItemId = await ctx.db.insert("stockItems", {
        clinicId,
        name: "Permission Gauze",
        isActive: true,
        lowStockThreshold: 5,
        assetValue: 2,
        createdAt: now,
        updatedAt: now,
      });
      await ctx.db.insert("branchStock", {
        clinicId,
        branchId: branch._id,
        stockItemId,
        physicalQuantity: 2,
        createdAt: now,
        updatedAt: now,
      });

      return member._id;
    });

    const visiblePopular = await dentist.user.authed.query(
      api.dashboard.getPopularTreatments,
      {},
    );
    const visibleStock = await dentist.user.authed.query(
      api.dashboard.getStockOverviewForActiveClinic,
      {},
    );
    expect(visiblePopular.data).toEqual([
      { title: "Permission Treatment", count: 1 },
    ]);
    expect(visibleStock.criticalItems).toHaveLength(1);

    await owner.authed.mutation(api.memberPermissions.upsertOverride, {
      clinicId,
      memberId,
      permissionName: PERMISSIONS.DASHBOARD_READ,
      effect: "revoke",
    });

    const hiddenPopular = await dentist.user.authed.query(
      api.dashboard.getPopularTreatments,
      {},
    );
    const hiddenStock = await dentist.user.authed.query(
      api.dashboard.getStockOverviewForActiveClinic,
      {},
    );

    expect(hiddenPopular.data).toEqual([]);
    expect(hiddenStock).toMatchObject({
      counts: { total: 0, available: 0, lowStock: 0, outOfStock: 0 },
      criticalItems: [],
      branches: [],
    });
  });
});

describe("dashboard today visits", () => {
  test("allows clients to omit the current timestamp", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    await expect(
      owner.authed.query(api.dashboard.getTodayVisits, {
        referenceTimestamp: Date.UTC(2026, 0, 15, 12, 0, 0, 0),
        timezoneOffsetMinutes: 0,
      }),
    ).resolves.toEqual([]);
  });

  test("returns unfinished future visits scheduled for today", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Pat Ient",
    });

    const currentTimestamp = Date.UTC(2026, 0, 15, 10, 0, 0, 0);
    const visitIds = await t.run(async (ctx) => {
      const member = await ctx.db
        .query("clinicMembers")
        .withIndex("by_user_and_clinic", (q) =>
          q.eq("userId", owner.userId).eq("clinicId", clinicId),
        )
        .unique();
      if (!member) {
        throw new Error("owner member missing");
      }

      const dentist = await ctx.db
        .query("dentists")
        .withIndex("by_member", (q) => q.eq("memberId", member._id))
        .unique();
      if (!dentist) {
        throw new Error("owner dentist missing");
      }

      const branch = await ctx.db
        .query("branches")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
        .first();
      if (!branch) {
        throw new Error("branch missing");
      }

      const insertVisit = async (
        title: string,
        scheduledAt: number,
        status:
          | "scheduled"
          | "completed"
          | "cancelled"
          | "no_show" = "scheduled",
      ): Promise<Id<"visits">> =>
        await ctx.db.insert("visits", {
          clinicId,
          patientId,
          dentistId: dentist._id,
          branchId: branch._id,
          title,
          status,
          scheduledAt,
          endTime: scheduledAt + 30 * 60 * 1000,
          totalPrice: 0,
          createdAt: currentTimestamp,
          updatedAt: currentTimestamp,
        });

      return {
        past: await insertVisit(
          "Past visit",
          currentTimestamp - 30 * 60 * 1000,
        ),
        exactlyNow: await insertVisit("Starting now", currentTimestamp),
        futureSoon: await insertVisit(
          "Future soon",
          currentTimestamp + 30 * 60 * 1000,
        ),
        futureLater: await insertVisit(
          "Future later",
          currentTimestamp + 6 * 60 * 60 * 1000,
        ),
        tomorrow: await insertVisit(
          "Tomorrow",
          currentTimestamp + 24 * 60 * 60 * 1000,
        ),
        completedFuture: await insertVisit(
          "Completed future",
          currentTimestamp + 60 * 60 * 1000,
          "completed",
        ),
      };
    });

    const rows = await owner.authed.query(api.dashboard.getTodayVisits, {
      currentTimestamp,
      referenceTimestamp: Date.UTC(2026, 0, 15, 12, 0, 0, 0),
      timezoneOffsetMinutes: 0,
    });

    expect(rows.map((row) => row.id)).toEqual([
      visitIds.futureSoon,
      visitIds.futureLater,
    ]);
    expect(rows.map((row) => row.id)).not.toContain(visitIds.past);
    expect(rows.map((row) => row.id)).not.toContain(visitIds.exactlyNow);
    expect(rows.map((row) => row.id)).not.toContain(visitIds.tomorrow);
    expect(rows.map((row) => row.id)).not.toContain(visitIds.completedFuture);

    const laterRows = await owner.authed.query(api.dashboard.getTodayVisits, {
      currentTimestamp: currentTimestamp + 45 * 60 * 1000,
      referenceTimestamp: Date.UTC(2026, 0, 15, 12, 0, 0, 0),
      timezoneOffsetMinutes: 0,
    });

    expect(laterRows.map((row) => row.id)).toEqual([visitIds.futureLater]);
  });

  test("uses treatment plan invoice targets for treatment plan visits", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const { id: patientId } = await owner.authed.mutation(api.patients.create, {
      clinicId,
      fullName: "Plan Patient",
    });

    const { dentistId, branchId } = await t.run(async (ctx) => {
      const member = await ctx.db
        .query("clinicMembers")
        .withIndex("by_user_and_clinic", (q) =>
          q.eq("userId", owner.userId).eq("clinicId", clinicId),
        )
        .unique();
      if (!member) {
        throw new Error("owner member missing");
      }

      const dentist = await ctx.db
        .query("dentists")
        .withIndex("by_member", (q) => q.eq("memberId", member._id))
        .unique();
      if (!dentist) {
        throw new Error("owner dentist missing");
      }

      const branch = await ctx.db
        .query("branches")
        .withIndex("by_clinic", (q) => q.eq("clinicId", clinicId))
        .first();
      if (!branch) {
        throw new Error("branch missing");
      }

      return { dentistId: dentist._id, branchId: branch._id };
    });
    const currentTimestamp = Date.UTC(2026, 0, 15, 10, 0, 0, 0);
    const scheduledAt = currentTimestamp + 60 * 60 * 1000;
    const treatmentPlan = await owner.authed.mutation(
      api.treatmentPlans.create,
      {
        clinicId,
        patientId,
        dentistId,
        title: "Plan invoice target",
      },
    );
    const planInvoiceId = treatmentPlan.invoice?.id;
    if (!planInvoiceId) {
      throw new Error("treatment plan invoice missing");
    }
    const { visitId } = await owner.authed.mutation(api.visits.create, {
      clinicId,
      patientId,
      dentistId,
      branchId,
      treatmentPlanId: treatmentPlan.treatmentPlanId,
      scheduledAt,
      endTime: scheduledAt + 30 * 60 * 1000,
    });

    const rows = await owner.authed.query(api.dashboard.getTodayVisits, {
      currentTimestamp,
      referenceTimestamp: Date.UTC(2026, 0, 15, 12, 0, 0, 0),
      timezoneOffsetMinutes: 0,
    });
    const row = rows.find((item) => item.id === visitId);

    expect(row).toMatchObject({
      id: visitId,
      treatmentPlanId: treatmentPlan.treatmentPlanId,
      invoiceId: planInvoiceId,
      invoiceStatus: "pending",
    });
  });
});

async function insertTreatment(
  ctx: TestRunCtx,
  clinicId: Id<"clinics">,
  name: string,
  at: number,
): Promise<Id<"treatments">> {
  return await ctx.db.insert("treatments", {
    clinicId,
    name,
    price: 100,
    isActive: true,
    createdAt: at,
    updatedAt: at,
  });
}

async function insertPopularTreatmentVisit(
  ctx: TestRunCtx,
  args: {
    clinicId: Id<"clinics">;
    patientId: Id<"patients">;
    dentistId: Id<"dentists">;
    branchId: Id<"branches">;
    status: "scheduled" | "completed" | "cancelled";
    deletedAt?: number;
    at: number;
  },
): Promise<Id<"visits">> {
  return await ctx.db.insert("visits", {
    clinicId: args.clinicId,
    patientId: args.patientId,
    dentistId: args.dentistId,
    branchId: args.branchId,
    status: args.status,
    totalPrice: 0,
    deletedAt: args.deletedAt,
    createdAt: args.at,
    updatedAt: args.at,
  });
}

async function insertLine(
  ctx: TestRunCtx,
  clinicId: Id<"clinics">,
  visitId: Id<"visits">,
  treatmentId: Id<"treatments">,
  at: number,
): Promise<void> {
  await ctx.db.insert("visitToothTreatments", {
    clinicId,
    visitId,
    treatmentId,
    toothNumber: 11,
    catalogPrice: 100,
    effectivePrice: 100,
    createdAt: at,
    updatedAt: at,
  });
}
