export const keys = {
  all: ['subscriptions'] as const,
  info: (organizationId?: string) =>
    [...keys.all, 'info', organizationId] as const,
  usage: () => [...keys.all, 'usage'] as const,
  plans: () => [...keys.all, 'plans'] as const,
  changePlan: ['subscriptions', 'change-plan'] as const,
  cancel: ['subscriptions', 'cancel'] as const,
  restore: ['subscriptions', 'restore'] as const
};

export const subscriptionsKeys = keys;
