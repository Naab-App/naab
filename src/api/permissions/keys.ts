export const keys = {
  all: ['permissions'] as const,
  my: (params?: { organizationId?: string | null; userId?: string | null }) =>
    [
      ...keys.all,
      'my',
      params?.organizationId ?? null,
      params?.userId ?? null
    ] as const,
  grouped: () => [...keys.all, 'grouped'] as const,
  members: () => [...keys.all, 'members'] as const,
  member: (memberId: string) => [...keys.members(), memberId] as const,
  setMember: ['permissions', 'members', 'set'] as const,
  resetMember: ['permissions', 'members', 'reset'] as const
};

export const permissionsKeys = keys;
