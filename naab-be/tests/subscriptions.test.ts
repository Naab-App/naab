import { afterEach, describe, expect, test, vi } from 'vitest';
import { api, internal } from '../convex/_generated/api';
import type { Id } from '../convex/_generated/dataModel';
import { ERROR_CODES } from '../convex/lib/errors';
import { DEFAULT_TRIAL_DAYS, toMsFromDays } from '../convex/lib/subscriptions';
import {
  createAuthedUser,
  expectRejectedWithCode,
  insertSystemRole,
  makeTest
} from './helpers';

const TRIAL_START = new Date('2026-04-18T00:00:00.000Z');
const MIGRATION_TIME = new Date('2026-05-04T00:00:00.000Z');
type T = ReturnType<typeof makeTest>;
type Authed = Awaited<ReturnType<typeof createAuthedUser>>['authed'];

afterEach(() => vi.useRealTimers());

async function setupOwner(t: T, at = TRIAL_START) {
  vi.useFakeTimers();
  vi.setSystemTime(at);
  await insertSystemRole(t, 'owner');
  return createAuthedUser(t);
}

async function setupOwnerPlain(t: T) {
  await insertSystemRole(t, 'owner');
  return createAuthedUser(t);
}

const createClinic = (authed: Authed, name: string, slug: string) =>
  authed.mutation(api.clinics.create, { name, slug });

const subscriptionView = (authed: Authed, clinicId: Id<'clinics'>) =>
  authed.query(api.subscriptions.getForClinic, {
    clinicId,
    currentTimestamp: Date.now()
  });

const clinicSub = (t: T, clinicId: Id<'clinics'>) =>
  t.run((ctx) =>
    ctx.db
      .query('clinicSubscriptions')
      .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
      .unique()
  );

const accountTrial = (t: T, userId: Id<'users'>) =>
  t.run((ctx) =>
    ctx.db
      .query('accountTrials')
      .withIndex('by_user', (q) => q.eq('userId', userId))
      .unique()
  );

const advanceTrialDays = (days: number, extraMs = 0) =>
  vi.advanceTimersByTime(toMsFromDays(days) + extraMs);

async function ownerSuperAdminWithTwoClinics(t: T) {
  vi.useFakeTimers();
  vi.setSystemTime(TRIAL_START);
  await insertSystemRole(t, 'owner');
  const owner = await createAuthedUser(t, { email: 'owner@example.com' });
  const superAdmin = await createAuthedUser(t, {
    email: 'superadmin@example.com',
    isSuperAdmin: true
  });
  const paidClinic = await createClinic(owner.authed, 'Alpha Clinic', 'alpha-clinic');
  const trialClinic = await createClinic(owner.authed, 'Beta Clinic', 'beta-clinic');
  return { owner, superAdmin, paidClinic, trialClinic, now: Date.now() };
}

describe('subscriptions', () => {
  test('creating a clinic provisions a starter trial automatically', async () => {
    const t = makeTest();
    const { authed, userId } = await setupOwner(t);
    const { clinicId } = await createClinic(authed, 'Alpha Clinic', 'alpha-clinic');
    const subscription = await subscriptionView(authed, clinicId);

    expect(subscription).toMatchObject({
      plan: 'STARTER',
      status: 'trialing',
      hasAccess: true,
      isTrialExpired: false
    });
    expect(subscription.trialEnd).not.toBeNull();

    const [clinicSubscription, trial] = await Promise.all([
      clinicSub(t, clinicId),
      accountTrial(t, userId)
    ]);
    expect(clinicSubscription).toMatchObject({
      source: 'system_trial',
      trialConsumedPlans: ['STARTER'],
      trialStartedAt: trial?.startedAt,
      trialEndsAt: trial?.endsAt
    });
    expect(typeof clinicSubscription?.scheduledTransitionId).toBe('string');
  });

  test('multiple clinics from one owner share the account trial window', async () => {
    const t = makeTest();
    const { authed, userId } = await setupOwner(t);
    const first = await createClinic(authed, 'Alpha Clinic', 'alpha-clinic');
    advanceTrialDays(1);
    const second = await createClinic(authed, 'Beta Clinic', 'beta-clinic');
    const [firstSubscription, secondSubscription, trial] = await Promise.all([
      clinicSub(t, first.clinicId),
      clinicSub(t, second.clinicId),
      accountTrial(t, userId)
    ]);

    expect(firstSubscription?.trialStartedAt).toBe(trial?.startedAt);
    expect(secondSubscription?.trialStartedAt).toBe(trial?.startedAt);
    expect(firstSubscription?.trialEndsAt).toBe(secondSubscription?.trialEndsAt);
    expect(secondSubscription?.trialEndsAt).toBe(trial?.endsAt);
  });

  test('creating a clinic after the account trial expires does not grant another trial', async () => {
    const t = makeTest();
    const { authed, userId } = await setupOwner(t);
    await createClinic(authed, 'Alpha Clinic', 'alpha-clinic');
    advanceTrialDays(DEFAULT_TRIAL_DAYS, 1_000);
    const second = await createClinic(authed, 'Beta Clinic', 'beta-clinic');
    const [subscription, secondSubscription, trial] = await Promise.all([
      subscriptionView(authed, second.clinicId),
      clinicSub(t, second.clinicId),
      accountTrial(t, userId)
    ]);

    expect(subscription).toMatchObject({ status: 'none', trialEnd: null });
    expect(secondSubscription).toBeNull();
    expect(trial?.endsAt).toBeLessThanOrEqual(Date.now());
  });

  test('trial expiry flips access off once the scheduled transition runs', async () => {
    const t = makeTest();
    const { authed } = await setupOwner(t);
    const { clinicId } = await createClinic(authed, 'Alpha Clinic', 'alpha-clinic');
    advanceTrialDays(DEFAULT_TRIAL_DAYS, 1_000);
    await t.finishAllScheduledFunctions(() => vi.runOnlyPendingTimers());

    expect(await subscriptionView(authed, clinicId)).toMatchObject({
      status: 'trialing',
      hasAccess: false,
      isTrialExpired: true
    });
  });

  test('startTrial reuses the account window and fails after account trial expiry', async () => {
    const t = makeTest();
    const { authed } = await setupOwner(t);
    await createClinic(authed, 'Alpha Clinic', 'alpha-clinic');
    advanceTrialDays(1);
    const second = await createClinic(authed, 'Beta Clinic', 'beta-clinic');
    const before = await clinicSub(t, second.clinicId);

    await authed.mutation(api.subscriptions.startTrial, {
      clinicId: second.clinicId,
      plan: 'PROFESSIONAL'
    });

    expect(await subscriptionView(authed, second.clinicId)).toMatchObject({
      plan: 'PROFESSIONAL',
      status: 'trialing',
      hasAccess: true,
      trialEnd: before?.trialEndsAt
        ? new Date(before.trialEndsAt).toISOString()
        : null
    });

    advanceTrialDays(DEFAULT_TRIAL_DAYS);
    const third = await createClinic(authed, 'Gamma Clinic', 'gamma-clinic');
    await expectRejectedWithCode(
      authed.mutation(api.subscriptions.startTrial, {
        clinicId: third.clinicId,
        plan: 'STARTER'
      }),
      ERROR_CODES.SUBSCRIPTION_TRIAL_ALREADY_USED
    );
  });

  test('super admins can activate a paid plan without ending the owner free trial', async () => {
    const t = makeTest();
    const { superAdmin, owner, paidClinic, trialClinic, now } =
      await ownerSuperAdminWithTwoClinics(t);

    await superAdmin.authed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: paidClinic.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active'
    });

    const [paidSubscription, trialSubscription, trial] = await Promise.all([
      clinicSub(t, paidClinic.clinicId),
      clinicSub(t, trialClinic.clinicId),
      accountTrial(t, owner.userId)
    ]);

    expect(paidSubscription).toMatchObject({
      status: 'active',
      plan: 'PROFESSIONAL'
    });
    expect(trial?.endsAt).toBeGreaterThan(now);
    expect(trialSubscription).toMatchObject({
      status: 'trialing',
      trialEndsAt: trial?.endsAt
    });
    expect(trialSubscription?.deactivatedAt).toBeUndefined();
  });

  test('super admins can end the owner free trial while activating a paid plan', async () => {
    const t = makeTest();
    const { superAdmin, owner, paidClinic, trialClinic, now } =
      await ownerSuperAdminWithTwoClinics(t);

    await superAdmin.authed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: paidClinic.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active',
      endFreeTrial: true
    });

    const [paidSubscription, trialSubscription, trial] = await Promise.all([
      clinicSub(t, paidClinic.clinicId),
      clinicSub(t, trialClinic.clinicId),
      accountTrial(t, owner.userId)
    ]);

    expect(paidSubscription).toMatchObject({
      status: 'active',
      plan: 'PROFESSIONAL'
    });
    expect(trial?.endsAt).toBe(now);
    expect(trialSubscription).toMatchObject({
      status: 'trialing',
      trialEndsAt: now,
      deactivatedAt: now
    });
  });

  test('migration resets owner account trials without downgrading paid subscriptions', async () => {
    const t = makeTest();
    const { superAdmin, owner, paidClinic, trialClinic } =
      await ownerSuperAdminWithTwoClinics(t);

    await superAdmin.authed.mutation(api.subscriptions.adminActivatePlan, {
      clinicId: paidClinic.clinicId,
      plan: 'PROFESSIONAL',
      status: 'active'
    });

    await t.run(async (ctx) => {
      for (const row of await ctx.db.query('accountTrials').collect()) {
        await ctx.db.delete(row._id);
      }
    });

    vi.setSystemTime(MIGRATION_TIME);
    const migrationResult = await t.mutation(
      internal['internal/migrations'].resetAccountTrialsForCurrentOwners,
      {}
    );
    const [paidSubscription, trialSubscription, trial] = await Promise.all([
      clinicSub(t, paidClinic.clinicId),
      clinicSub(t, trialClinic.clinicId),
      accountTrial(t, owner.userId)
    ]);

    expect(migrationResult).toMatchObject({
      ownersReset: 1,
      totalClinics: 2,
      resetSubscriptions: 1,
      preservedPaidSubscriptions: 1
    });
    expect(paidSubscription).toMatchObject({
      status: 'active',
      plan: 'PROFESSIONAL',
      source: 'admin'
    });
    expect(trialSubscription).toMatchObject({
      status: 'trialing',
      source: 'system_trial',
      trialStartedAt: trial?.startedAt,
      trialEndsAt: trial?.endsAt
    });
    expect(trial?.startedAt).toBe(Date.now());
  });
});
