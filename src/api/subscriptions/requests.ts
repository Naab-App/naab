import { apiClient } from '@/api/openapi-instance';

import type {
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  CreateBillingPortalRequest,
  CreateBillingPortalResponse,
  ListSubscriptionsResponse,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse,
  SubscriptionUsageResponse,
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse,
  UsageDetail
} from './types';

const EMPTY_USAGE_DETAIL: UsageDetail = {
  used: 0,
  limit: 0,
  remaining: 0,
  unlimited: true,
  percentUsed: 0
};

async function listSubscriptionsFn(referenceId?: string) {
  const response = (await apiClient.GET('/api/auth/subscription/list', {
    params: referenceId ? ({ query: { referenceId } } as never) : undefined
  })) as { data: ListSubscriptionsResponse | undefined };

  if (response.data === undefined) {
    throw new Error('No data returned from list subscriptions');
  }

  return response.data as ListSubscriptionsResponse;
}

async function upgradeSubscriptionFn(body: UpgradeSubscriptionRequest) {
  const response = await apiClient.POST('/api/auth/subscription/upgrade', {
    body
  });
  return response.data as UpgradeSubscriptionResponse;
}

async function cancelSubscriptionFn(body: CancelSubscriptionRequest) {
  const response = await apiClient.POST('/api/auth/subscription/cancel', {
    body
  });
  return response.data as CancelSubscriptionResponse;
}

async function restoreSubscriptionFn(body: RestoreSubscriptionRequest) {
  const response = await apiClient.POST('/api/auth/subscription/restore', {
    body
  });
  return response.data as RestoreSubscriptionResponse;
}

async function createBillingPortalFn(body: CreateBillingPortalRequest) {
  const response = await apiClient.POST(
    '/api/auth/subscription/billing-portal',
    {
      body
    }
  );
  return response.data as CreateBillingPortalResponse;
}

async function getSubscriptionUsageFn(): Promise<SubscriptionUsageResponse> {
  const response = await apiClient.GET('/api/v1/subscription/usage');
  if (response.data === undefined) {
    throw new Error('No data returned from subscription usage');
  }

  return {
    branches: response.data.branches,
    dentists: response.data.dentists,
    patients: response.data.patients,
    appointmentsThisMonth: response.data.appointments,
    teamMembers: response.data.teamMembers,
    storageMb: EMPTY_USAGE_DETAIL
  };
}

async function handleSubscriptionSuccessFn() {
  return apiClient.GET('/api/auth/subscription/success');
}

async function cancelSubscriptionCallbackFn() {
  return apiClient.GET('/api/auth/subscription/cancel/callback');
}

export const functions = {
  listSubscriptions: listSubscriptionsFn,
  upgradeSubscription: upgradeSubscriptionFn,
  cancelSubscription: cancelSubscriptionFn,
  restoreSubscription: restoreSubscriptionFn,
  createBillingPortal: createBillingPortalFn,
  getSubscriptionUsage: getSubscriptionUsageFn,
  handleSubscriptionSuccess: handleSubscriptionSuccessFn,
  cancelSubscriptionCallback: cancelSubscriptionCallbackFn
};

export {
  listSubscriptionsFn,
  upgradeSubscriptionFn,
  cancelSubscriptionFn,
  restoreSubscriptionFn,
  createBillingPortalFn,
  getSubscriptionUsageFn,
  handleSubscriptionSuccessFn,
  cancelSubscriptionCallbackFn
};
