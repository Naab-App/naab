import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { bootstrapClinic, createAuthedUser, makeTest } from "./helpers";

describe("warmup.forPaths", () => {
  test("forAppPaths returns patient list cache entries for /patients", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const result = await owner.authed.query(api.warmup.forAppPaths, {
      paths: ["/patients"],
    });

    expect(result.skippedPaths).toEqual([]);
    expect(
      result.entries.some((entry) => entry.ref === "patients:list"),
    ).toBe(true);
    expect(result.entries.length).toBeGreaterThan(0);
  });

  test("forAppPaths warms treatments listPage with table page args", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const result = await owner.authed.query(api.warmup.forAppPaths, {
      paths: ["/treatments"],
    });

    const mainList = result.entries.find(
      (entry) =>
        entry.ref === "treatments:listPage" &&
        typeof entry.args === "object" &&
        entry.args !== null &&
        (entry.args as { page?: number }).page === 1 &&
        (entry.args as { limit?: number }).limit === 10,
    );
    expect(mainList).toBeDefined();
  });

  test("forAppPaths handles full app path list with client hints", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);
    const paths = [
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

    const result = await owner.authed.query(api.warmup.forAppPaths, {
      paths,
      clientHints: {
        stockBranchScope: "__all_branches__",
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
      },
    });

    expect(result.skippedPaths).not.toEqual(paths);
    expect(result.entries.length).toBeGreaterThan(0);
  });

  test("forAppPathsAction warms treatments listPage with table page args", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const result = await owner.authed.action(api.warmup.forAppPathsAction, {
      paths: ["/treatments"],
    });

    const mainList = result.entries.find(
      (entry) =>
        entry.ref === "treatments:listPage" &&
        typeof entry.args === "object" &&
        entry.args !== null &&
        (entry.args as { page?: number }).page === 1 &&
        (entry.args as { limit?: number }).limit === 10,
    );
    expect(mainList).toBeDefined();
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

    const result = await owner.authed.query(api.warmup.forAppPaths, {
      paths: ["/dashboard"],
      clientHints: {
        stockBranchScope: branch.id,
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
      },
    });

    const stockOverview = result.entries.find(
      (entry) => entry.ref === "dashboard:getStockOverviewForActiveClinic",
    );
    expect(result.skippedPaths).toEqual([]);
    expect(stockOverview).toBeDefined();
    expect(stockOverview?.args).toEqual({ branchId: branch.id });
  });

  test("forAppPaths skips unknown paths", async () => {
    const t = makeTest();
    const { owner } = await bootstrapClinic(t);

    const result = await owner.authed.query(api.warmup.forAppPaths, {
      paths: ["/not-a-real-route"],
    });

    expect(result.entries).toEqual([]);
    expect(result.skippedPaths).toContain("/not-a-real-route");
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
    expect(
      adminResult.entries.some((entry) => entry.ref === "adminUsers:list"),
    ).toBe(true);
  });
});
