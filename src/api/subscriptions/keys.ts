export const keys = {
  all: ['subscriptions'] as const,
  info: (organizationId?: string) =>
    [...keys.all, 'info', organizationId] as const,
  lists: () => [...keys.all, 'list'] as const,
  list: (referenceId?: string) => [...keys.lists(), referenceId] as const,
  usage: () => [...keys.all, 'usage'] as const,
  plans: () => [...keys.all, 'plans'] as const,
  upgrade: ['subscriptions', 'upgrade'] as const,
  cancel: ['subscriptions', 'cancel'] as const,
  restore: ['subscriptions', 'restore'] as const,
  billingPortal: ['subscriptions', 'billing-portal'] as const
};

export const subscriptionsKeys = keys;
