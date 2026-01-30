export const permissionsKeys = {
  all: ['permissions'] as const,
  my: (params?: { organizationId?: string | null; userId?: string | null }) =>
    [
      ...permissionsKeys.all,
      'my',
      params?.organizationId ?? null,
      params?.userId ?? null
    ] as const,
  grouped: () => [...permissionsKeys.all, 'grouped'] as const,
  members: () => [...permissionsKeys.all, 'members'] as const,
  member: (memberId: string) => [...permissionsKeys.members(), memberId] as const,
  setMember: ['permissions', 'members', 'set'] as const,
  resetMember: ['permissions', 'members', 'reset'] as const
};
