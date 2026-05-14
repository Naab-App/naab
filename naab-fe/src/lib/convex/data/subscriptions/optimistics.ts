import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  type OptimisticMutationSnapshot,
  createOptimisticMutationSnapshot,
  updateMatchingConvexQueryDataForFunctionNames
} from '@/lib/convex/cache-updates';
import type {
  AdminUserClinicListItem,
  AdminUserClinicListResponse,
  AdminUserListItem,
  AdminUserListResponse,
  AdminUserResponse
} from '@/lib/convex/data/admin-users/types';
import type {
  ActiveSubscriptionInfoResponse,
  AdminActivateClinicPlanRequest,
  AdminEndUserTrialRequest,
  AdminEndUserTrialResponse,
  AdminExtendUserTrialRequest,
  AdminExtendUserTrialResponse,
  AdminSetUserSubscriptionEndedRequest,
  AdminSetUserSubscriptionEndedResponse,
  CancelSubscriptionRequest,
  ChangeSubscriptionPlanRequest,
  RestoreSubscriptionRequest,
  StartSubscriptionTrialRequest,
  SubscriptionInfoResponse,
  SubscriptionPlansResponse
} from '@/lib/convex/data/subscriptions/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

type SubscriptionInfo = NonNullable<ActiveSubscriptionInfoResponse>;
type SubscriptionInfoResult =
  | SubscriptionInfoResponse
  | ActiveSubscriptionInfoResponse;
type AdminUserCacheItem = AdminUserResponse | AdminUserListItem;
type AdminSubscription = NonNullable<AdminUserResponse['subscription']>;
type AdminSubscriptionPatch = Partial<AdminSubscription>;
type AdminSubscriptionUpdater = (
  subscription: AdminSubscription
) => AdminSubscription;

const SUBSCRIPTION_INFO_QUERY_NAMES = new Set([
  getFunctionName(convexApi.subscriptions.getForActiveClinic),
  getFunctionName(convexApi.subscriptions.getForClinic)
]);

const SUBSCRIPTION_PLAN_QUERY_NAMES = new Set([
  getFunctionName(convexApi.subscriptions.getPlans)
]);

const ADMIN_USER_LIST_QUERY_NAMES = new Set([
  getFunctionName(convexApi.adminUsers.list)
]);

const ADMIN_USER_DETAIL_QUERY_NAMES = new Set([
  getFunctionName(convexApi.adminUsers.get)
]);

const ADMIN_USER_CLINIC_QUERY_NAMES = new Set([
  getFunctionName(convexApi.adminUsers.listClinicsForUser)
]);

function sameId(left: unknown, right: unknown): boolean {
  return String(left) === String(right);
}

function toIsoString(timestamp: number | null | undefined): string | null {
  return typeof timestamp === 'number' && Number.isFinite(timestamp)
    ? new Date(timestamp).toISOString()
    : null;
}

function addDays(timestamp: number, days: number): number {
  return timestamp + days * 24 * 60 * 60 * 1000;
}

function parseTimestamp(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : null;
}

function createSnapshot(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): OptimisticMutationSnapshot {
  return createOptimisticMutationSnapshot(queryClient, rollbacks, {});
}

function updateSubscriptionInfoQueries(
  queryClient: QueryClient,
  updater: (
    previous: SubscriptionInfoResult | undefined
  ) => SubscriptionInfoResult | undefined,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<SubscriptionInfoResult>(
    queryClient,
    SUBSCRIPTION_INFO_QUERY_NAMES,
    (previous) => updater(previous),
    rollbacks
  );
}

function updateSubscriptionPlanQueries(
  queryClient: QueryClient,
  updater: (
    previous: SubscriptionPlansResponse | undefined
  ) => SubscriptionPlansResponse | undefined,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<SubscriptionPlansResponse>(
    queryClient,
    SUBSCRIPTION_PLAN_QUERY_NAMES,
    (previous) => updater(previous),
    rollbacks
  );
}

function updateCurrentPlan(
  plan: SubscriptionInfo['plan'],
  queryClient: QueryClient,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateSubscriptionPlanQueries(
    queryClient,
    (previous) => {
      if (!previous || previous.currentPlan === plan) {
        return previous;
      }

      return {
        ...previous,
        currentPlan: plan
      };
    },
    rollbacks
  );
}

function getSubscriptionInfoFromResult(
  data: SubscriptionInfo
): SubscriptionInfo {
  return {
    clinicId: data.clinicId,
    plan: data.plan,
    status: data.status,
    billingReferenceId: data.billingReferenceId,
    trialEnd: data.trialEnd,
    periodEnd: data.periodEnd,
    cancelAtPeriodEnd: data.cancelAtPeriodEnd,
    stripeSubscriptionId: data.stripeSubscriptionId,
    isTrialExpired: data.isTrialExpired,
    isInGracePeriod: data.isInGracePeriod,
    gracePeriodEnd: data.gracePeriodEnd,
    hasAccess: data.hasAccess
  };
}

export function syncSubscriptionInfoToCache(
  queryClient: QueryClient,
  data: SubscriptionInfo
): void {
  const next = getSubscriptionInfoFromResult(data);

  updateSubscriptionInfoQueries(queryClient, (previous) => {
    if (previous === undefined) {
      return previous;
    }

    if (previous !== null && !sameId(previous.clinicId, next.clinicId)) {
      return previous;
    }

    return next;
  });
  updateCurrentPlan(next.plan, queryClient);
}

export function applyOptimisticSubscriptionStartTrial(
  queryClient: QueryClient,
  body: StartSubscriptionTrialRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  updateSubscriptionInfoQueries(
    queryClient,
    (previous) => {
      if (previous == null) {
        return previous;
      }

      return {
        ...previous,
        plan: body.plan,
        status: 'trialing',
        cancelAtPeriodEnd: false,
        isTrialExpired: false,
        isInGracePeriod: false,
        hasAccess: true
      };
    },
    rollbacks
  );
  updateCurrentPlan(body.plan, queryClient, rollbacks);

  return createSnapshot(queryClient, rollbacks);
}

export function applyOptimisticSubscriptionChangePlan(
  queryClient: QueryClient,
  body: ChangeSubscriptionPlanRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  updateSubscriptionInfoQueries(
    queryClient,
    (previous) => {
      if (previous == null) {
        return previous;
      }

      return {
        ...previous,
        plan: body.plan,
        status: 'active',
        cancelAtPeriodEnd: false,
        isTrialExpired: false,
        isInGracePeriod: false,
        hasAccess: true
      };
    },
    rollbacks
  );
  updateCurrentPlan(body.plan, queryClient, rollbacks);

  return createSnapshot(queryClient, rollbacks);
}

export function applyOptimisticSubscriptionCancel(
  queryClient: QueryClient,
  _body: CancelSubscriptionRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  updateSubscriptionInfoQueries(
    queryClient,
    (previous) =>
      previous == null || previous.cancelAtPeriodEnd
        ? previous
        : {
            ...previous,
            cancelAtPeriodEnd: true
          },
    rollbacks
  );

  return createSnapshot(queryClient, rollbacks);
}

export function applyOptimisticSubscriptionRestore(
  queryClient: QueryClient,
  _body: RestoreSubscriptionRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  updateSubscriptionInfoQueries(
    queryClient,
    (previous) =>
      previous == null || !previous.cancelAtPeriodEnd
        ? previous
        : {
            ...previous,
            cancelAtPeriodEnd: false
          },
    rollbacks
  );

  return createSnapshot(queryClient, rollbacks);
}

function patchAdminSubscription(
  subscription: AdminSubscription,
  patch: AdminSubscriptionPatch
): AdminSubscription {
  return {
    ...subscription,
    ...patch
  };
}

function updateAdminUserSubscriptionByClinic<TUser extends AdminUserCacheItem>(
  user: TUser,
  clinicId: string,
  updater: AdminSubscriptionUpdater
): TUser {
  let changed = false;
  let nextSubscription = user.subscription;

  if (nextSubscription && sameId(nextSubscription.clinicId, clinicId)) {
    nextSubscription = updater(nextSubscription);
    changed = true;
  }

  const nextClinics = user.clinics.map((clinic) => {
    if (
      !clinic.subscription ||
      (!sameId(clinic.id, clinicId) &&
        !sameId(clinic.subscription.clinicId, clinicId))
    ) {
      return clinic;
    }

    changed = true;

    return {
      ...clinic,
      subscription: updater(clinic.subscription)
    };
  });

  if (!changed) {
    return user;
  }

  return {
    ...user,
    subscription: nextSubscription,
    clinics: nextClinics
  } as TUser;
}

function updateAdminUserTrialSubscriptions<TUser extends AdminUserCacheItem>(
  user: TUser,
  updater: AdminSubscriptionUpdater
): TUser {
  let changed = false;
  let nextSubscription = user.subscription;

  if (nextSubscription?.status === 'trialing') {
    nextSubscription = updater(nextSubscription);
    changed = true;
  }

  const nextClinics = user.clinics.map((clinic) => {
    if (clinic.subscription?.status !== 'trialing') {
      return clinic;
    }

    changed = true;

    return {
      ...clinic,
      subscription: updater(clinic.subscription)
    };
  });

  if (!changed) {
    return user;
  }

  return {
    ...user,
    subscription: nextSubscription,
    clinics: nextClinics
  } as TUser;
}

function updateAdminUsers(
  queryClient: QueryClient,
  updater: <TUser extends AdminUserCacheItem>(user: TUser) => TUser,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<AdminUserListResponse>(
    queryClient,
    ADMIN_USER_LIST_QUERY_NAMES,
    (previous) => {
      if (!previous) {
        return previous;
      }

      let changed = false;
      const data = previous.data.map((user) => {
        const next = updater(user);
        if (next !== user) {
          changed = true;
        }

        return next;
      });

      return changed
        ? {
            ...previous,
            data
          }
        : previous;
    },
    rollbacks
  );

  updateMatchingConvexQueryDataForFunctionNames<AdminUserResponse>(
    queryClient,
    ADMIN_USER_DETAIL_QUERY_NAMES,
    (previous) => (previous ? updater(previous) : previous),
    rollbacks
  );
}

function updateAdminClinicLists(
  queryClient: QueryClient,
  updater: (
    clinic: AdminUserClinicListItem,
    args: Record<string, unknown> | null
  ) => AdminUserClinicListItem,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<AdminUserClinicListResponse>(
    queryClient,
    ADMIN_USER_CLINIC_QUERY_NAMES,
    (previous, args) => {
      if (!previous) {
        return previous;
      }

      let changed = false;
      const next = previous.map((clinic) => {
        const updated = updater(clinic, args);
        if (updated !== clinic) {
          changed = true;
        }

        return updated;
      });

      return changed ? next : previous;
    },
    rollbacks
  );
}

function isClinicListForUser(
  args: Record<string, unknown> | null,
  userId: string
): boolean {
  return sameId(args?.userId, userId);
}

function updateAdminClinicByClinicId(
  clinic: AdminUserClinicListItem,
  clinicId: string,
  updater: AdminSubscriptionUpdater
): AdminUserClinicListItem {
  if (
    !clinic.subscription ||
    (!sameId(clinic.id, clinicId) &&
      !sameId(clinic.subscription.clinicId, clinicId))
  ) {
    return clinic;
  }

  return {
    ...clinic,
    subscription: updater(clinic.subscription)
  };
}

function updateAdminTrialClinic(
  clinic: AdminUserClinicListItem,
  updater: AdminSubscriptionUpdater
): AdminUserClinicListItem {
  if (clinic.subscription?.status !== 'trialing') {
    return clinic;
  }

  return {
    ...clinic,
    subscription: updater(clinic.subscription)
  };
}

function subscriptionAccessForStatus(
  status: AdminSubscription['status']
): boolean {
  return status === 'active' || status === 'trialing';
}

export function applyOptimisticAdminActivatePlan(
  queryClient: QueryClient,
  body: AdminActivateClinicPlanRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const status = body.status ?? 'active';
  const periodEnd = toIsoString(body.periodEndsAt);
  const subscriptionUpdater: AdminSubscriptionUpdater = (subscription) =>
    patchAdminSubscription(subscription, {
      plan: body.plan,
      status,
      source: 'admin',
      trialEnd: null,
      periodEnd: periodEnd ?? subscription.periodEnd,
      cancelAtPeriodEnd: body.cancelAtPeriodEnd ?? false,
      isTrialExpired: false,
      isInGracePeriod: false,
      hasAccess: subscriptionAccessForStatus(status)
    });

  updateAdminUsers(
    queryClient,
    (user) =>
      updateAdminUserSubscriptionByClinic(
        user,
        body.clinicId,
        subscriptionUpdater
      ),
    rollbacks
  );
  updateAdminClinicLists(
    queryClient,
    (clinic) =>
      updateAdminClinicByClinicId(clinic, body.clinicId, subscriptionUpdater),
    rollbacks
  );

  return createSnapshot(queryClient, rollbacks);
}

function buildEndedSubscriptionPatch(
  ended: boolean,
  now: number
): AdminSubscriptionPatch {
  if (ended) {
    return {
      status: 'canceled',
      periodEnd: toIsoString(now),
      cancelAtPeriodEnd: false,
      isInGracePeriod: false,
      hasAccess: false
    };
  }

  return {
    status: 'active',
    source: 'admin',
    periodEnd: toIsoString(addDays(now, 30)),
    cancelAtPeriodEnd: false,
    isTrialExpired: false,
    isInGracePeriod: false,
    hasAccess: true
  };
}

export function applyOptimisticAdminSetUserSubscriptionEnded(
  queryClient: QueryClient,
  body: AdminSetUserSubscriptionEndedRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const clinicId = body.clinicId;
  if (!clinicId) {
    return createSnapshot(queryClient, rollbacks);
  }

  const patch = buildEndedSubscriptionPatch(body.ended, Date.now());
  const subscriptionUpdater: AdminSubscriptionUpdater = (subscription) =>
    patchAdminSubscription(subscription, patch);

  updateAdminUsers(
    queryClient,
    (user) =>
      updateAdminUserSubscriptionByClinic(user, clinicId, subscriptionUpdater),
    rollbacks
  );
  updateAdminClinicLists(
    queryClient,
    (clinic) =>
      updateAdminClinicByClinicId(clinic, clinicId, subscriptionUpdater),
    rollbacks
  );

  return createSnapshot(queryClient, rollbacks);
}

export function syncAdminSetUserSubscriptionEndedToCache(
  queryClient: QueryClient,
  data: AdminSetUserSubscriptionEndedResponse
): void {
  const patch = buildEndedSubscriptionPatch(data.ended, Date.now());
  const subscriptionUpdater: AdminSubscriptionUpdater = (subscription) =>
    patchAdminSubscription(subscription, patch);

  updateAdminUsers(queryClient, (user) =>
    updateAdminUserSubscriptionByClinic(
      user,
      data.clinicId,
      subscriptionUpdater
    )
  );
  updateAdminClinicLists(queryClient, (clinic) =>
    updateAdminClinicByClinicId(clinic, data.clinicId, subscriptionUpdater)
  );
}

function getExtendedTrialEnd(
  subscription: AdminSubscription,
  days: number
): string {
  const now = Date.now();
  const currentTrialEnd = parseTimestamp(subscription.trialEnd);
  const base = Math.max(currentTrialEnd ?? now, now);

  return new Date(addDays(base, days)).toISOString();
}

function buildExtendTrialUpdater(days: number): AdminSubscriptionUpdater {
  return (subscription) =>
    patchAdminSubscription(subscription, {
      status: 'trialing',
      trialEnd: getExtendedTrialEnd(subscription, days),
      isTrialExpired: false,
      isInGracePeriod: false,
      hasAccess: true
    });
}

function buildSetTrialEndUpdater(
  trialEndsAt: number
): AdminSubscriptionUpdater {
  const trialEnd = toIsoString(trialEndsAt);
  const isTrialExpired = trialEndsAt <= Date.now();

  return (subscription) =>
    patchAdminSubscription(subscription, {
      status: 'trialing',
      trialEnd,
      isTrialExpired,
      hasAccess: !isTrialExpired
    });
}

function updateAdminUserTrialByUserId<TUser extends AdminUserCacheItem>(
  user: TUser,
  userId: string,
  updater: AdminSubscriptionUpdater
): TUser {
  return sameId(user.id, userId)
    ? updateAdminUserTrialSubscriptions(user, updater)
    : user;
}

export function applyOptimisticAdminExtendUserTrial(
  queryClient: QueryClient,
  body: AdminExtendUserTrialRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const updater = buildExtendTrialUpdater(body.days);

  updateAdminUsers(
    queryClient,
    (user) => updateAdminUserTrialByUserId(user, body.userId, updater),
    rollbacks
  );
  updateAdminClinicLists(
    queryClient,
    (clinic, args) =>
      isClinicListForUser(args, body.userId)
        ? updateAdminTrialClinic(clinic, updater)
        : clinic,
    rollbacks
  );

  return createSnapshot(queryClient, rollbacks);
}

export function syncAdminExtendUserTrialToCache(
  queryClient: QueryClient,
  data: AdminExtendUserTrialResponse
): void {
  const updater = buildSetTrialEndUpdater(data.trialEndsAt);

  updateAdminUsers(queryClient, (user) =>
    updateAdminUserTrialByUserId(user, data.userId, updater)
  );
  updateAdminClinicLists(queryClient, (clinic, args) =>
    isClinicListForUser(args, data.userId)
      ? updateAdminTrialClinic(clinic, updater)
      : clinic
  );
}

function buildEndTrialUpdater(trialEndsAt: number): AdminSubscriptionUpdater {
  const trialEnd = toIsoString(trialEndsAt);

  return (subscription) =>
    patchAdminSubscription(subscription, {
      status: 'trialing',
      trialEnd,
      isTrialExpired: true,
      isInGracePeriod: false,
      hasAccess: false
    });
}

export function applyOptimisticAdminEndUserTrial(
  queryClient: QueryClient,
  body: AdminEndUserTrialRequest
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const updater = buildEndTrialUpdater(Date.now());

  updateAdminUsers(
    queryClient,
    (user) => updateAdminUserTrialByUserId(user, body.userId, updater),
    rollbacks
  );
  updateAdminClinicLists(
    queryClient,
    (clinic, args) =>
      isClinicListForUser(args, body.userId)
        ? updateAdminTrialClinic(clinic, updater)
        : clinic,
    rollbacks
  );

  return createSnapshot(queryClient, rollbacks);
}

export function syncAdminEndUserTrialToCache(
  queryClient: QueryClient,
  data: AdminEndUserTrialResponse
): void {
  const updater = buildEndTrialUpdater(data.trialEndsAt);

  updateAdminUsers(queryClient, (user) =>
    updateAdminUserTrialByUserId(user, data.userId, updater)
  );
  updateAdminClinicLists(queryClient, (clinic, args) =>
    isClinicListForUser(args, data.userId)
      ? updateAdminTrialClinic(clinic, updater)
      : clinic
  );
}
