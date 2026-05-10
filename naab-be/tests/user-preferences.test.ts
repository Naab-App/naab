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
        language: "system",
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
          columnOrder: [{ columnId: "name", visible: true }],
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
});
