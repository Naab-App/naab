import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import type { WarmupEntry } from "../convex/model/warmup/types";
import { bootstrapClinic, createAuthedUser, makeTest } from "./helpers";

type Owner = Awaited<ReturnType<typeof bootstrapClinic>>["owner"];

const FULL_APP_PATHS = [
  "/",
  "/dashboard",
  "/patients",
  "/reservations",
  "/sales",
  "/stock",
  "/stock/new",
  "/families",
  "/branches",
  "/schedule",
  "/staff",
  "/clinic",
  "/treasury",
  "/reports",
  "/treatments",
  "/medicines",
  "/allergies",
  "/settings",
  "/profile",
];

function entryByRef(entries: WarmupEntry[], ref: string) {
  return entries.find((entry) => entry.ref === ref);
}

function findTreatmentsListPage(entries: WarmupEntry[]) {
  return entries.find(
    (entry) =>
      entry.ref === "treatments:listPage" &&
      typeof entry.args === "object" &&
      entry.args !== null &&
      (entry.args as { page?: number; limit?: number }).page === 1 &&
      (entry.args as { page?: number; limit?: number }).limit === 10,
  );
}

function appWarmup(
  owner: Owner,
  paths: string[],
  clientHints?: { stockBranchScope?: string; timezoneOffsetMinutes?: number },
) {
  return owner.authed.query(api.warmup.forAppPaths, { paths, clientHints });
}

describe("warmup.forPaths", () => {
  test("forAppPaths returns patient list cache entries for /patients", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await appWarmup(owner, ["/patients"]);
    expect(result.skippedPaths).toEqual([]);
    expect(entryByRef(result.entries, "patients:list")).toBeDefined();
    expect(result.entries.length).toBeGreaterThan(0);
  });

  test("forAppPaths warms treatments listPage with table page args", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    expect(
      findTreatmentsListPage((await appWarmup(owner, ["/treatments"])).entries),
    ).toBeDefined();
  });

  test("forAppPaths handles full app path list with client hints", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await appWarmup(owner, FULL_APP_PATHS, {
      stockBranchScope: "__all_branches__",
      timezoneOffsetMinutes: new Date().getTimezoneOffset(),
    });
    expect(result.skippedPaths).not.toEqual(FULL_APP_PATHS);
    expect(result.entries.length).toBeGreaterThan(0);
  });

  test("forAppPathsAction warms treatments listPage with table page args", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await owner.authed.action(api.warmup.forAppPathsAction, {
      paths: ["/treatments"],
    });
    expect(findTreatmentsListPage(result.entries)).toBeDefined();
    expect(result.skippedPaths).toEqual([]);
  });

  test("forAppPaths warms dashboard stock overview with branch scope from client hints", async () => {
    const t = makeTest();
    const { owner, clinicId } = await bootstrapClinic(t);
    const branch = await owner.authed.mutation(api.branches.create, {
      clinicId,
      name: "Warmup Branch",
      code: "WB1",
    });
    const result = await appWarmup(owner, ["/dashboard"], {
      stockBranchScope: branch.id,
      timezoneOffsetMinutes: new Date().getTimezoneOffset(),
    });
    const stockOverview = entryByRef(
      result.entries,
      "dashboard:getStockOverviewForActiveClinic",
    );
    expect(result.skippedPaths).toEqual([]);
    expect(stockOverview).toBeDefined();
    expect(stockOverview?.args).toEqual({ branchId: branch.id });
  });

  test("forAppPaths warms reservations calendar queries with linked dentist mustInclude", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const staffContext = await owner.authed.query(
      api.clinicMembers.getContext,
      {},
    );
    const result = await appWarmup(owner, ["/reservations"]);
    const visitList = entryByRef(result.entries, "visits:listDetailed");
    const dentistsSummary = entryByRef(result.entries, "dentists:summary");
    const patientsList = entryByRef(result.entries, "patients:list");
    const patientsSummary = entryByRef(result.entries, "patients:getSummary");
    const branchesList = entryByRef(result.entries, "branches:listPage");

    expect(result.skippedPaths).toEqual([]);
    expect(visitList).toBeDefined();
    expect(dentistsSummary).toBeDefined();
    expect(patientsList).toBeDefined();
    expect(patientsSummary).toBeDefined();
    expect(branchesList).toBeDefined();
    expect(dentistsSummary?.args).toEqual({
      page: 1,
      limit: 200,
      mustInclude: staffContext.dentistId,
    });
  });

  test("forAppPaths warms notifications for any app path", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await appWarmup(owner, ["/profile"]);
    const notificationsList = entryByRef(result.entries, "notifications:listMine");
    const unreadCount = entryByRef(
      result.entries,
      "notifications:getUnreadCount",
    );

    expect(result.skippedPaths).toEqual([]);
    expect(notificationsList).toBeDefined();
    expect(notificationsList?.args).toEqual({ limit: 20 });
    expect(unreadCount).toBeDefined();
    expect(unreadCount?.args).toEqual({});
  });

  test("forAppPaths skips unknown paths but still warms global queries", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await appWarmup(owner, ["/not-a-real-route"]);
    expect(result.skippedPaths).toContain("/not-a-real-route");
    expect(entryByRef(result.entries, "notifications:listMine")).toBeDefined();
    expect(
      entryByRef(result.entries, "notifications:getUnreadCount"),
    ).toBeDefined();
  });

  test("forAdminPaths requires super admin for /users", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);
    const memberResult = await owner.authed.query(api.warmup.forAdminPaths, {
      paths: ["/users"],
    });
    expect(memberResult.entries).toEqual([]);
    expect(memberResult.skippedPaths).toContain("/users");

    const superAdmin = await createAuthedUser(t, {
      email: "super@example.com",
      isSuperAdmin: true,
    });
    const adminResult = await superAdmin.authed.query(api.warmup.forAdminPaths, {
      paths: ["/users"],
    });
    expect(adminResult.skippedPaths).toEqual([]);
    expect(entryByRef(adminResult.entries, "adminUsers:list")).toBeDefined();
  });

  test("forAuthPaths returns clinic selection cache entries for /select-clinic", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await owner.authed.query(api.warmup.forAuthPaths, {
      paths: ["/select-clinic"],
    });
    expect(result.skippedPaths).toEqual([]);
    expect(entryByRef(result.entries, "clinics:listForSelection")).toBeDefined();
    expect(entryByRef(result.entries, "clinics:getActive")).toBeDefined();
  });

  test("forAuthPathsAction warms clinic selection for /select-clinic", async () => {
    const { owner } = await bootstrapClinic(makeTest());
    const result = await owner.authed.action(api.warmup.forAuthPathsAction, {
      paths: ["/select-clinic"],
    });
    expect(result.skippedPaths).toEqual([]);
    expect(entryByRef(result.entries, "clinics:listForSelection")).toBeDefined();
    expect(entryByRef(result.entries, "clinics:getActive")).toBeDefined();
  });
});
