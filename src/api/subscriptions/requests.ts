import { apiClient } from '../openapi-instance';
import type {
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  CreateBillingPortalRequest,
  CreateBillingPortalResponse,
  ListSubscriptionsResponse,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse,
  SubscriptionInfoResponse,
  SubscriptionPlansResponse,
  SubscriptionUsageResponse,
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse
} from './types';

async function listSubscriptionsFn(referenceId?: string) {
  const response = (await apiClient.GET('/api/auth/subscription/list', {
    params: referenceId ? { query: { referenceId } } : undefined
  } as never)) as { data: ListSubscriptionsResponse | undefined };

  if (response.data === undefined) {
    throw new Error('No data returned from list subscriptions');
  }

  return response.data;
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

async function getSubscriptionInfoFn(): Promise<SubscriptionInfoResponse> {
  const response = await apiClient.GET('/api/v1/subscription');
  if (response.data === undefined) {
    throw new Error('No data returned from subscription info');
  }

  return response.data as SubscriptionInfoResponse;
}

async function getSubscriptionUsageFn(): Promise<SubscriptionUsageResponse> {
  const response = await apiClient.GET('/api/v1/subscription/usage');
  if (response.data === undefined) {
    throw new Error('No data returned from subscription usage');
  }

  return response.data as SubscriptionUsageResponse;
}

async function getSubscriptionPlansFn(): Promise<SubscriptionPlansResponse> {
  const response = await apiClient.GET('/api/v1/subscription/plans');
  if (response.data === undefined) {
    throw new Error('No data returned from subscription plans');
  }

  return response.data as SubscriptionPlansResponse;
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
  getSubscriptionInfo: getSubscriptionInfoFn,
  getSubscriptionUsage: getSubscriptionUsageFn,
  getSubscriptionPlans: getSubscriptionPlansFn,
  handleSubscriptionSuccess: handleSubscriptionSuccessFn,
  cancelSubscriptionCallback: cancelSubscriptionCallbackFn
};

export {
  listSubscriptionsFn,
  upgradeSubscriptionFn,
  cancelSubscriptionFn,
  restoreSubscriptionFn,
  createBillingPortalFn,
  getSubscriptionInfoFn,
  getSubscriptionUsageFn,
  getSubscriptionPlansFn,
  handleSubscriptionSuccessFn,
  cancelSubscriptionCallbackFn
};
