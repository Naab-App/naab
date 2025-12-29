import type { components, paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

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
export type UpgradeSubscriptionResponse =
  200 extends keyof UpgradeSubscriptionResponses
    ? UpgradeSubscriptionResponses[200]['content']['application/json']
    : unknown;

export type CancelSubscriptionRequest = NonNullable<
  paths['/api/auth/subscription/cancel']['post']['requestBody']
>['content']['application/json'];
type CancelSubscriptionResponses =
  paths['/api/auth/subscription/cancel']['post']['responses'];
export type CancelSubscriptionResponse =
  200 extends keyof CancelSubscriptionResponses
    ? CancelSubscriptionResponses[200]['content']['application/json']
    : unknown;

export type RestoreSubscriptionRequest = NonNullable<
  paths['/api/auth/subscription/restore']['post']['requestBody']
>['content']['application/json'];
type RestoreSubscriptionResponses =
  paths['/api/auth/subscription/restore']['post']['responses'];
export type RestoreSubscriptionResponse =
  200 extends keyof RestoreSubscriptionResponses
    ? RestoreSubscriptionResponses[200]['content']['application/json']
    : unknown;

type ListSubscriptionsResponses =
  paths['/api/auth/subscription/list']['get']['responses'];
export type ListSubscriptionsResponse =
  200 extends keyof ListSubscriptionsResponses
    ? ListSubscriptionsResponses[200]['content']['application/json']
    : unknown;

export type CreateBillingPortalRequest = NonNullable<
  paths['/api/auth/subscription/billing-portal']['post']['requestBody']
>['content']['application/json'];
type CreateBillingPortalResponses =
  paths['/api/auth/subscription/billing-portal']['post']['responses'];
export type CreateBillingPortalResponse =
  200 extends keyof CreateBillingPortalResponses
    ? CreateBillingPortalResponses[200]['content']['application/json']
    : unknown;

export type SubscriptionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;


