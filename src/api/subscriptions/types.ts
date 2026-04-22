import type { UseQueryOptions } from '@tanstack/react-query';

export type SubscriptionStatus =
  | 'active'
  | 'trialing'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid'
  | 'paused'
  | 'none';

export type SubscriptionPlan = 'starter' | 'professional' | 'enterprise';

export type ConvexSubscriptionPlan =
  | 'STARTER'
  | 'PROFESSIONAL'
  | 'ENTERPRISE';

export interface SubscriptionUsageDetail {
  used: number;
  limit: number;
  remaining: number;
  unlimited: boolean;
  percentUsed: number;
}

export interface SubscriptionUsageResponse {
  branches: SubscriptionUsageDetail;
  dentists: SubscriptionUsageDetail;
  patients: SubscriptionUsageDetail;
  visits: SubscriptionUsageDetail;
  teamMembers: SubscriptionUsageDetail;
}

export interface SubscriptionInfoResponse {
  clinicId: string;
  plan: ConvexSubscriptionPlan;
  status: SubscriptionStatus;
  limits: {
    maxBranches: number;
    maxDentists: number;
    maxPatients: number;
    maxVisits: number;
    maxStorageMb: number;
    maxTeamMembers: number;
  };
  usage: {
    branches: number;
    dentists: number;
    patients: number;
    visits: number;
    storageMb: number;
    teamMembers: number;
  };
  billingReferenceId: string | null;
  trialEnd: string | null;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
  isTrialExpired: boolean;
  isInGracePeriod: boolean;
  gracePeriodEnd: string | null;
  hasAccess: boolean;
}

export interface SubscriptionPlanItem {
  id: ConvexSubscriptionPlan;
  name: string;
  trialDays: number;
  limits: SubscriptionInfoResponse['limits'];
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlanItem[];
  currentPlan: ConvexSubscriptionPlan | null;
}

export interface ChangeSubscriptionPlanRequest {
  clinicId: string;
  plan: SubscriptionPlan;
}

export type ChangeSubscriptionPlanResponse = SubscriptionInfoResponse;

export interface CancelSubscriptionRequest {
  clinicId: string;
}

export type CancelSubscriptionResponse = SubscriptionInfoResponse;

export interface RestoreSubscriptionRequest {
  clinicId: string;
}

export type RestoreSubscriptionResponse = SubscriptionInfoResponse;

export type SubscriptionsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export type PlanItem = SubscriptionPlansResponse['plans'][number];

export type PlanLimits = PlanItem['limits'];

export type LimitType =
  | 'branches'
  | 'dentists'
  | 'patients'
  | 'visits'
  | 'teamMembers'
  | 'storage';
