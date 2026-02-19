export const keys = {
  all: ['subscriptions'] as const,
  list: ['subscriptions', 'list'] as const,
  usage: ['subscriptions', 'usage'] as const,
  plans: ['subscriptions', 'plans'] as const,
  upgrade: ['subscriptions', 'upgrade'] as const,
  cancel: ['subscriptions', 'cancel'] as const,
  restore: ['subscriptions', 'restore'] as const,
  billingPortal: ['subscriptions', 'billing-portal'] as const
};

export const subscriptionsKeys = keys;
