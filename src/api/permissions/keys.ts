export const permissionsKeys = {
  all: ['permissions'] as const,
  my: () => [...permissionsKeys.all, 'my'] as const
};
