import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { createAuthedUser, makeTest } from "./helpers";

describe("userPreferences", () => {
  test("getMy returns frontend-aligned defaults before a row exists", async () => {
    const t = makeTest();
    const { authed, userId } = await createAuthedUser(t);

    const preferences = await authed.query(api.userPreferences.getMy, {});

    expect(preferences).toMatchObject({
      id: null,
      userId,
      appearance: {
        language: "ar",
        primaryColor: "#2e6acd",
        foregroundOverride: "auto",
        fontSize: "medium",
        theme: "light",
        starredColors: [],
        sidebar: "open",
        sidebarLastOpen: true,
        hideNumbers: false,
        openCommandPaletteOnType: true,
        reduceMotion: false,
        unsavedChangesBehaviour: "ask",
        calendarZoom: 1,
        useVisits: true,
        alwaysShowNumpad: false,
      },
      calendar: {
        view: "month",
        rangeDays: 1,
        timeZone: "UTC",
        timeZoneMode: "system",
      },
      tablePreferences: {},
      createdAt: null,
      updatedAt: null,
    });
  });

  test("updateMy creates a row and preserves unspecified defaults", async () => {
    const t = makeTest();
    const { authed, userId } = await createAuthedUser(t);

    const updated = await authed.mutation(api.userPreferences.updateMy, {
      language: "en",
      fontSize: "large",
      hideNumbers: true,
      reduceMotion: true,
      sidebar: "remember",
      tablePreferences: {
        dashboard: {
          columnOrder: [{ columnId: "name" }],
        },
      },
    });

    const stored = await t.run(async (ctx) => {
      return await ctx.db
        .query("userPreferences")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
    });

    expect(stored).not.toBeNull();
    expect(updated.id).toBe(stored?._id ?? null);
    expect(updated.appearance.language).toBe("en");
    expect(updated.appearance.fontSize).toBe("large");
    expect(updated.appearance.hideNumbers).toBe(true);
    expect(updated.appearance.reduceMotion).toBe(true);
    expect(updated.appearance.sidebar).toBe("remember");
    expect(updated.appearance.openCommandPaletteOnType).toBe(true);
    expect(updated.appearance.useVisits).toBe(true);
    expect(updated.appearance.alwaysShowNumpad).toBe(false);
    expect(updated.appearance.primaryColor).toBe("#2e6acd");
    expect(updated.tablePreferences.dashboard?.columnOrder).toHaveLength(1);
  });

  test("updateMy patches only provided fields and keeps users isolated", async () => {
    const t = makeTest();
    const owner = await createAuthedUser(t, {
      email: "owner@example.com",
    });
    const teammate = await createAuthedUser(t, {
      email: "teammate@example.com",
    });

    await owner.authed.mutation(api.userPreferences.updateMy, {
      hideNumbers: true,
      useVisits: false,
    });
    await teammate.authed.mutation(api.userPreferences.updateMy, {
      alwaysShowNumpad: true,
    });

    const ownerUpdated = await owner.authed.mutation(
      api.userPreferences.updateMy,
      {
        openCommandPaletteOnType: false,
      },
    );
    const teammatePreferences = await teammate.authed.query(
      api.userPreferences.getMy,
      {},
    );

    expect(ownerUpdated.appearance.hideNumbers).toBe(true);
    expect(ownerUpdated.appearance.useVisits).toBe(false);
    expect(ownerUpdated.appearance.openCommandPaletteOnType).toBe(false);
    expect(ownerUpdated.appearance.alwaysShowNumpad).toBe(false);

    expect(teammatePreferences.appearance.hideNumbers).toBe(false);
    expect(teammatePreferences.appearance.useVisits).toBe(true);
    expect(teammatePreferences.appearance.openCommandPaletteOnType).toBe(true);
    expect(teammatePreferences.appearance.alwaysShowNumpad).toBe(true);
  });

  test("getMy tolerates duplicate preference rows for a user", async () => {
    const t = makeTest();
    const { authed, userId } = await createAuthedUser(t);

    const [olderId, newerId] = await t.run(async (ctx) => {
      const older = await ctx.db.insert("userPreferences", {
        userId,
        language: "en",
        fontSize: "small",
        createdAt: 100,
        updatedAt: 100,
      });
      const newer = await ctx.db.insert("userPreferences", {
        userId,
        language: "ar",
        fontSize: "medium",
        createdAt: 200,
        updatedAt: 200,
      });

      return [older, newer] as const;
    });

    const preferences = await authed.query(api.userPreferences.getMy, {});

    expect(preferences.id).toBe(newerId);
    expect(preferences.id).not.toBe(olderId);
    expect(preferences.appearance.language).toBe("ar");

    const updated = await authed.mutation(api.userPreferences.updateMy, {
      fontSize: "large",
    });
    const rows = await t.run(async (ctx) => {
      return await ctx.db
        .query("userPreferences")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
    });
    const newerRow = rows.find((row) => row._id === newerId);
    const olderRow = rows.find((row) => row._id === olderId);

    expect(updated.id).toBe(newerId);
    expect(newerRow?.fontSize).toBe("large");
    expect(olderRow?.fontSize).toBe("small");
  });
});
