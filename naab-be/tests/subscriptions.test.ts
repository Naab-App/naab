import { afterEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import { ERROR_CODES } from '../convex/lib/errors';
import { toMsFromDays } from '../convex/lib/subscriptions';
import {
  createAuthedUser,
  expectAppErrorCode,
  insertSystemRole,
  makeTest
} from './helpers';

afterEach(() => {
  vi.useRealTimers();
});

describe('subscriptions', () => {
  test('creating a clinic provisions a starter trial automatically', async () => {
    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed, userId } = await createAuthedUser(t);

    const created = await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    const subscription = await authed.query(api.subscriptions.getForClinic, {
      clinicId: created.clinicId,
      currentTimestamp: Date.now()
    });

    expect(subscription.plan).toBe('STARTER');
    expect(subscription.status).toBe('trialing');
    expect(subscription.hasAccess).toBe(true);
    expect(subscription.isTrialExpired).toBe(false);
    expect(subscription.trialEnd).not.toBeNull();

    const stored = await t.run(async (ctx) => {
      const clinicSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', created.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { clinicSubscription, accountTrial };
    });

    expect(stored.clinicSubscription?.source).toBe('system_trial');
    expect(stored.clinicSubscription?.trialConsumedPlans).toEqual(['STARTER']);
    expect(stored.clinicSubscription?.trialStartedAt).toBe(
      stored.accountTrial?.startedAt
    );
    expect(stored.clinicSubscription?.trialEndsAt).toBe(
      stored.accountTrial?.endsAt
    );
    expect(typeof stored.clinicSubscription?.scheduledTransitionId).toBe(
      'string'
    );
  });

  test('multiple clinics from one owner share the account trial window', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed, userId } = await createAuthedUser(t);

    const first = await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    vi.advanceTimersByTime(toMsFromDays(1));

    const second = await authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    const stored = await t.run(async (ctx) => {
      const firstSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', first.clinicId))
        .unique();
      const secondSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', second.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { firstSubscription, secondSubscription, accountTrial };
    });

    expect(stored.firstSubscription?.trialStartedAt).toBe(
      stored.accountTrial?.startedAt
    );
    expect(stored.secondSubscription?.trialStartedAt).toBe(
      stored.accountTrial?.startedAt
    );
    expect(stored.firstSubscription?.trialEndsAt).toBe(
      stored.secondSubscription?.trialEndsAt
    );
    expect(stored.secondSubscription?.trialEndsAt).toBe(
      stored.accountTrial?.endsAt
    );
  });

  test('creating a clinic after the account trial expires does not grant another trial', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed, userId } = await createAuthedUser(t);

    await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    vi.advanceTimersByTime(toMsFromDays(14) + 1_000);

    const second = await authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    const subscription = await authed.query(api.subscriptions.getForClinic, {
      clinicId: second.clinicId,
      currentTimestamp: Date.now()
    });
    const stored = await t.run(async (ctx) => {
      const secondSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', second.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { secondSubscription, accountTrial };
    });

    expect(subscription.status).toBe('none');
    expect(subscription.trialEnd).toBeNull();
    expect(stored.secondSubscription).toBeNull();
    expect(stored.accountTrial?.endsAt).toBeLessThanOrEqual(Date.now());
  });

  test('trial expiry flips access off once the scheduled transition runs', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed } = await createAuthedUser(t);

    const created = await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    vi.advanceTimersByTime(toMsFromDays(14) + 1_000);
    await t.finishAllScheduledFunctions(() => {
      vi.runOnlyPendingTimers();
    });

    const subscription = await authed.query(api.subscriptions.getForClinic, {
      clinicId: created.clinicId,
      currentTimestamp: Date.now()
    });

    expect(subscription.status).toBe('trialing');
    expect(subscription.hasAccess).toBe(false);
    expect(subscription.isTrialExpired).toBe(true);
  });

  test('startTrial reuses the account window and fails after account trial expiry', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed } = await createAuthedUser(t);

    await authed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    vi.advanceTimersByTime(toMsFromDays(1));

    const second = await authed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    const before = await t.run(async (ctx) => {
      return await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', second.clinicId))
        .unique();
    });

    await authed.mutation(api.subscriptions.startTrial, {
      clinicId: second.clinicId,
      plan: 'PROFESSIONAL'
    });

    const updated = await authed.query(api.subscriptions.getForClinic, {
      clinicId: second.clinicId,
      currentTimestamp: Date.now()
    });

    expect(updated.plan).toBe('PROFESSIONAL');
    expect(updated.status).toBe('trialing');
    expect(updated.hasAccess).toBe(true);
    expect(updated.trialEnd).toBe(
      before?.trialEndsAt ? new Date(before.trialEndsAt).toISOString() : null
    );

    vi.advanceTimersByTime(toMsFromDays(14));

    const third = await authed.mutation(api.clinics.create, {
      name: 'Gamma Clinic',
      slug: 'gamma-clinic'
    });

    try {
      await authed.mutation(api.subscriptions.startTrial, {
        clinicId: third.clinicId,
        plan: 'STARTER'
      });
      throw new Error('expected expired account trial to fail');
    } catch (error) {
      expectAppErrorCode(error, ERROR_CODES.SUBSCRIPTION_TRIAL_ALREADY_USED);
    }
  });

  test('super admins can reset the owner account trial for a clinic', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed: ownerAuthed, userId } = await createAuthedUser(t, {
      email: 'owner@example.com'
    });
    const { authed: superAdminAuthed } = await createAuthedUser(t, {
      email: 'superadmin@example.com',
      isSuperAdmin: true
    });

    await ownerAuthed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    vi.advanceTimersByTime(toMsFromDays(14) + 1_000);

    const second = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    await superAdminAuthed.mutation(api.subscriptions.adminStartTrial, {
      clinicId: second.clinicId,
      plan: 'ENTERPRISE'
    });

    const stored = await t.run(async (ctx) => {
      const subscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', second.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { subscription, accountTrial };
    });

    expect(stored.subscription?.plan).toBe('ENTERPRISE');
    expect(stored.subscription?.status).toBe('trialing');
    expect(stored.subscription?.trialEndsAt).toBe(stored.accountTrial?.endsAt);
    expect(stored.accountTrial?.plan).toBe('ENTERPRISE');
    expect(stored.accountTrial?.source).toBe('admin');
  });

  test('super admins can activate a paid plan without ending the owner free trial', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed: ownerAuthed, userId } = await createAuthedUser(t, {
      email: 'owner@example.com'
    });
    const { authed: superAdminAuthed } = await createAuthedUser(t, {
      email: 'superadmin@example.com',
      isSuperAdmin: true
    });

    const paidClinic = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });
    const trialClinic = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    const now = Date.now();
    await superAdminAuthed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: paidClinic.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active'
    });

    const stored = await t.run(async (ctx) => {
      const paidSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', paidClinic.clinicId))
        .unique();
      const trialSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', trialClinic.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { paidSubscription, trialSubscription, accountTrial };
    });

    expect(stored.paidSubscription?.status).toBe('active');
    expect(stored.paidSubscription?.plan).toBe('PROFESSIONAL');
    expect(stored.accountTrial?.endsAt).toBeGreaterThan(now);
    expect(stored.trialSubscription?.status).toBe('trialing');
    expect(stored.trialSubscription?.trialEndsAt).toBe(
      stored.accountTrial?.endsAt
    );
    expect(stored.trialSubscription?.deactivatedAt).toBeUndefined();
  });

  test('super admins can end the owner free trial while activating a paid plan', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed: ownerAuthed, userId } = await createAuthedUser(t, {
      email: 'owner@example.com'
    });
    const { authed: superAdminAuthed } = await createAuthedUser(t, {
      email: 'superadmin@example.com',
      isSuperAdmin: true
    });

    const paidClinic = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });
    const trialClinic = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    const now = Date.now();
    await superAdminAuthed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: paidClinic.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active',
      endFreeTrial: true
    });

    const stored = await t.run(async (ctx) => {
      const paidSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', paidClinic.clinicId))
        .unique();
      const trialSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', trialClinic.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { paidSubscription, trialSubscription, accountTrial };
    });

    expect(stored.paidSubscription?.status).toBe('active');
    expect(stored.paidSubscription?.plan).toBe('PROFESSIONAL');
    expect(stored.accountTrial?.endsAt).toBe(now);
    expect(stored.trialSubscription?.status).toBe('trialing');
    expect(stored.trialSubscription?.trialEndsAt).toBe(now);
    expect(stored.trialSubscription?.deactivatedAt).toBe(now);
  });

  test('super admins can remove a clinic plan and access falls back immediately', async () => {
    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed: ownerAuthed } = await createAuthedUser(t, {
      email: 'owner@example.com'
    });
    const { authed: superAdminAuthed } = await createAuthedUser(t, {
      email: 'superadmin@example.com',
      isSuperAdmin: true
    });

    const created = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });

    await superAdminAuthed.mutation(api.subscriptions.adminRemovePlan, {
      clinicId: created.clinicId
    });

    const removed = await ownerAuthed.query(api.subscriptions.getForClinic, {
      clinicId: created.clinicId,
      currentTimestamp: Date.now()
    });

    expect(removed.status).toBe('canceled');
    expect(removed.hasAccess).toBe(true);
    expect(removed.isTrialExpired).toBe(false);
  });

  test('migration resets owner account trials without downgrading paid subscriptions', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T00:00:00.000Z'));

    const t = makeTest();
    await insertSystemRole(t, 'owner');
    const { authed: ownerAuthed, userId } = await createAuthedUser(t, {
      email: 'owner@example.com'
    });
    const { authed: superAdminAuthed } = await createAuthedUser(t, {
      email: 'superadmin@example.com',
      isSuperAdmin: true
    });

    const paidClinic = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Alpha Clinic',
      slug: 'alpha-clinic'
    });
    const trialClinic = await ownerAuthed.mutation(api.clinics.create, {
      name: 'Beta Clinic',
      slug: 'beta-clinic'
    });

    await superAdminAuthed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: paidClinic.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active'
    });

    await t.run(async (ctx) => {
      const trials = await ctx.db.query('accountTrials').collect();
      for (const trial of trials) {
        await ctx.db.delete(trial._id);
      }
    });

    vi.setSystemTime(new Date('2026-05-04T00:00:00.000Z'));

    const migrationResult = await t.mutation(
      internal['internal/migrations'].resetAccountTrialsForCurrentOwners,
      {}
    );

    const stored = await t.run(async (ctx) => {
      const paidSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', paidClinic.clinicId))
        .unique();
      const trialSubscription = await ctx.db
        .query('clinicSubscriptions')
        .withIndex('by_clinic', (q) => q.eq('clinicId', trialClinic.clinicId))
        .unique();
      const accountTrial = await ctx.db
        .query('accountTrials')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .unique();

      return { paidSubscription, trialSubscription, accountTrial };
    });

    expect(migrationResult.ownersReset).toBe(1);
    expect(migrationResult.totalClinics).toBe(2);
    expect(migrationResult.resetSubscriptions).toBe(1);
    expect(migrationResult.preservedPaidSubscriptions).toBe(1);
    expect(stored.paidSubscription?.status).toBe('active');
    expect(stored.paidSubscription?.plan).toBe('PROFESSIONAL');
    expect(stored.paidSubscription?.source).toBe('admin');
    expect(stored.trialSubscription?.status).toBe('trialing');
    expect(stored.trialSubscription?.source).toBe('system_trial');
    expect(stored.trialSubscription?.trialStartedAt).toBe(
      stored.accountTrial?.startedAt
    );
    expect(stored.trialSubscription?.trialEndsAt).toBe(
      stored.accountTrial?.endsAt
    );
    expect(stored.accountTrial?.startedAt).toBe(Date.now());
  });
});
