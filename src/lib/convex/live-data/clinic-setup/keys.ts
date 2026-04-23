export const keys = {
  all: ['clinic-setup'] as const,
  list: () => [...keys.all, 'list'] as const,
  active: () => [...keys.all, 'active'] as const,
  create: () => [...keys.all, 'create'] as const,
  setActive: () => [...keys.all, 'set-active'] as const
};
