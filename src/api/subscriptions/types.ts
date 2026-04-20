import type { components, paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

type ResponseContent<
  TResponses,
  TCode extends number | string
> = TCode extends keyof TResponses
  ? TResponses[TCode] extends {
      content: { 'application/json': infer TContent };
    }
    ? TContent
    : unknown
  : unknown;

export type Subscription = components['schemas']['Subscription'];

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid'
  | 'paused';

export type SubscriptionPlan = 'starter' | 'professional' | 'enterprise';

export type UpgradeSubscriptionRequest = NonNullable<
  paths['/api/auth/subscription/upgrade']['post']['requestBody']
>['content']['application/json'];
type UpgradeSubscriptionResponses =
  paths['/api/auth/subscription/upgrade']['post']['responses'];
export type UpgradeSubscriptionResponse = ResponseContent<
  UpgradeSubscriptionResponses,
  200
>;

export type CancelSubscriptionRequest = NonNullable<
  paths['/api/auth/subscription/cancel']['post']['requestBody']
>['content']['application/json'];
type CancelSubscriptionResponses =
  paths['/api/auth/subscription/cancel']['post']['responses'];
export type CancelSubscriptionResponse = ResponseContent<
  CancelSubscriptionResponses,
  200
>;

export type RestoreSubscriptionRequest = NonNullable<
  paths['/api/auth/subscription/restore']['post']['requestBody']
>['content']['application/json'];
type RestoreSubscriptionResponses =
  paths['/api/auth/subscription/restore']['post']['responses'];
export type RestoreSubscriptionResponse = ResponseContent<
  RestoreSubscriptionResponses,
  200
>;

type ListSubscriptionsResponses =
  paths['/api/auth/subscription/list']['get']['responses'];
export type ListSubscriptionsResponse = ResponseContent<
  ListSubscriptionsResponses,
  200
>;

export type CreateBillingPortalRequest = NonNullable<
  paths['/api/auth/subscription/billing-portal']['post']['requestBody']
>['content']['application/json'];
type CreateBillingPortalResponses =
  paths['/api/auth/subscription/billing-portal']['post']['responses'];
export type CreateBillingPortalResponse = ResponseContent<
  CreateBillingPortalResponses,
  200
>;

export type SubscriptionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export interface UsageDetail {
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  percentUsed: number;
}

export interface SubscriptionUsageResponse {
  branches: UsageDetail;
  dentists: UsageDetail;
  patients: UsageDetail;
  visits: UsageDetail;
  teamMembers: UsageDetail;
}

export type SubscriptionInfoResponse =
  paths['/api/v1/subscription']['get']['responses']['200']['content']['application/json'];

export type SubscriptionPlansResponse =
  paths['/api/v1/subscription/plans']['get']['responses']['200']['content']['application/json'];

export type PlanItem = SubscriptionPlansResponse['plans'][number];

export type PlanLimits = PlanItem['limits'];

export type LimitType =
  | 'branches'
  | 'dentists'
  | 'patients'
  | 'visits'
  | 'teamMembers'
  | 'storage';
