export type SubscriptionPlan = 'starter' | 'professional' | 'enterprise';

export type LimitType =
  | 'branches'
  | 'dentists'
  | 'patients'
  | 'appointments'
  | 'visits'
  | 'teamMembers'
  | 'storage';

export interface TierLimits {
  maxBranches: number;
  maxDentists: number;
  maxPatients: number;
  maxAppointmentsPerMonth: number;
  maxStorageMb: number;
  maxTeamMembers: number;
}

export const SUBSCRIPTION_LIMITS: Record<
  Uppercase<SubscriptionPlan>,
  TierLimits
> = {
  STARTER: {
    maxBranches: 1,
    maxDentists: 5,
    maxPatients: 500,
    maxAppointmentsPerMonth: 500,
    maxStorageMb: 2048,
    maxTeamMembers: 5
  },
  PROFESSIONAL: {
    maxBranches: 3,
    maxDentists: 15,
    maxPatients: 2000,
    maxAppointmentsPerMonth: 2000,
    maxStorageMb: 10240,
    maxTeamMembers: 15
  },
  ENTERPRISE: {
    maxBranches: -1,
    maxDentists: -1,
    maxPatients: -1,
    maxAppointmentsPerMonth: -1,
    maxStorageMb: -1,
    maxTeamMembers: -1
  }
};

export const LIMIT_TYPE_TO_KEY: Record<LimitType, keyof TierLimits> = {
  branches: 'maxBranches',
  dentists: 'maxDentists',
  patients: 'maxPatients',
  appointments: 'maxAppointmentsPerMonth',
  visits: 'maxAppointmentsPerMonth',
  teamMembers: 'maxTeamMembers',
  storage: 'maxStorageMb'
};

export const isUnlimited = (limit: number): boolean => limit === -1;

export const getPlanLimits = (plan: SubscriptionPlan): TierLimits => {
  const normalizedPlan = plan.toUpperCase() as Uppercase<SubscriptionPlan>;
  return SUBSCRIPTION_LIMITS[normalizedPlan] ?? SUBSCRIPTION_LIMITS.STARTER;
};

export const getLimitForType = (
  plan: SubscriptionPlan,
  type: LimitType
): number => {
  const limits = getPlanLimits(plan);
  const key = LIMIT_TYPE_TO_KEY[type];
  return limits[key];
};
