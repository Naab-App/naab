import { describe, expect, test } from 'vitest';
import { api } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { USER_PREFERENCE_DEFAULTS } from '../convex/model/userPreferences';
import { createAuthedUser, makeTest } from './helpers';

type TestCtx = ReturnType<typeof makeTest>;

async function uniquePrefsForUser(t: TestCtx, userId: Id<'users'>) {
  return t.run((ctx) =>
    ctx.db
      .query('userPreferences')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .unique()
  );
}

describe('userPreferences', () => {
  test('getMy returns frontend-aligned defaults before a row exists', async () => {
    const t = makeTest();
    const { authed, userId } = await createAuthedUser(t);

    expect(await authed.query(api.userPreferences.getMy, {})).toMatchObject({
      id: null,
      userId,
      ...USER_PREFERENCE_DEFAULTS,
      createdAt: null,
      updatedAt: null,
    });
  });

  test('updateMy creates a row and preserves unspecified defaults', async () => {
    const t = makeTest();
    const { authed, userId } = await createAuthedUser(t);

    const updated = await authed.mutation(api.userPreferences.updateMy, {
      language: 'en',
      fontSize: 'large',
      hideNumbers: true,
      reduceMotion: true,
      sidebar: 'remember',
      tablePreferences: {
        dashboard: { columnOrder: [{ columnId: 'name' }] },
      },
    });

    const stored = await uniquePrefsForUser(t, userId);

    expect(stored).not.toBeNull();
    expect(updated).toMatchObject({
      id: stored?._id ?? null,
      appearance: {
        language: 'en',
        fontSize: 'large',
        hideNumbers: true,
        reduceMotion: true,
        sidebar: 'remember',
        openCommandPaletteOnType: true,
        useVisits: true,
        alwaysShowNumpad: false,
        primaryColor: USER_PREFERENCE_DEFAULTS.appearance.primaryColor,
      },
      tablePreferences: {
        dashboard: { columnOrder: [{ columnId: 'name' }] },
      },
    });
  });

  test('updateMy patches only provided fields and keeps users isolated', async () => {
    const t = makeTest();
    const owner = await createAuthedUser(t, { email: 'owner@example.com' });
    const teammate = await createAuthedUser(t, {
      email: 'teammate@example.com',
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
      { openCommandPaletteOnType: false }
    );
    const teammatePreferences = await teammate.authed.query(
      api.userPreferences.getMy,
      {}
    );

    expect(ownerUpdated.appearance).toMatchObject({
      hideNumbers: true,
      useVisits: false,
      openCommandPaletteOnType: false,
      alwaysShowNumpad: false,
    });
    expect(teammatePreferences.appearance).toMatchObject({
      hideNumbers: false,
      useVisits: true,
      openCommandPaletteOnType: true,
      alwaysShowNumpad: true,
    });
  });

  test('getMy tolerates duplicate preference rows for a user', async () => {
    const t = makeTest();
    const { authed, userId } = await createAuthedUser(t);

    const [olderId, newerId] = await t.run(async (ctx) => {
      const older = await ctx.db.insert('userPreferences', {
        userId,
        language: 'en',
        fontSize: 'small',
        createdAt: 100,
        updatedAt: 100,
      });
      const newer = await ctx.db.insert('userPreferences', {
        userId,
        language: 'ar',
        fontSize: 'medium',
        createdAt: 200,
        updatedAt: 200,
      });
      return [older, newer] as const;
    });

    const preferences = await authed.query(api.userPreferences.getMy, {});
    expect(preferences).toMatchObject({
      id: newerId,
      appearance: { language: 'ar' },
    });
    expect(preferences.id).not.toBe(olderId);

    const updated = await authed.mutation(api.userPreferences.updateMy, {
      fontSize: 'large',
    });
    const rows = await t.run((ctx) =>
      ctx.db
        .query('userPreferences')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .collect()
    );
    const byId = new Map(rows.map((row) => [row._id, row]));

    expect(updated.id).toBe(newerId);
    expect(byId.get(newerId)?.fontSize).toBe('large');
    expect(byId.get(olderId)?.fontSize).toBe('small');
  });
});
