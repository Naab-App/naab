import { apiClient } from '@/api/openapi-instance';

import type {
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  CreateBillingPortalRequest,
  CreateBillingPortalResponse,
  ListSubscriptionsResponse,
  RestoreSubscriptionRequest,
  RestoreSubscriptionResponse,
  UpgradeSubscriptionRequest,
  UpgradeSubscriptionResponse
} from './types';

export async function listSubscriptionsFn() {
  const response = await apiClient.GET('/api/auth/subscription/list');
  return response.data as ListSubscriptionsResponse;
}

export async function upgradeSubscriptionFn(body: UpgradeSubscriptionRequest) {
  const response = await apiClient.POST('/api/auth/subscription/upgrade', { body });
  return response.data as UpgradeSubscriptionResponse;
}

export async function cancelSubscriptionFn(body: CancelSubscriptionRequest) {
  const response = await apiClient.POST('/api/auth/subscription/cancel', { body });
  return response.data as CancelSubscriptionResponse;
}

export async function restoreSubscriptionFn(body: RestoreSubscriptionRequest) {
  const response = await apiClient.POST('/api/auth/subscription/restore', { body });
  return response.data as RestoreSubscriptionResponse;
}

export async function createBillingPortalFn(body: CreateBillingPortalRequest) {
  const response = await apiClient.POST('/api/auth/subscription/billing-portal', {
    body
  });
  return response.data as CreateBillingPortalResponse;
}

// Callback-style endpoints (typically redirects). Exposed as request helpers for completeness.
export async function handleSubscriptionSuccessFn() {
  return apiClient.GET('/api/auth/subscription/success');
}

export async function cancelSubscriptionCallbackFn() {
  return apiClient.GET('/api/auth/subscription/cancel/callback');
}


