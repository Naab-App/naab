export const permissionsKeys = {
  all: ['permissions'] as const,
  my: (params?: { organizationId?: string | null; userId?: string | null }) =>
    [
      ...permissionsKeys.all,
      'my',
      params?.organizationId ?? null,
      params?.userId ?? null
    ] as const
};
