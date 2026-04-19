export const keys = {
  all: ['clinic-members'] as const,
  list: (clinicId: string | null | undefined) =>
    [...keys.all, 'list', clinicId ?? 'none'] as const,
  invite: () => [...keys.all, 'invite'] as const,
  cancelInvite: () => [...keys.all, 'cancel-invite'] as const
};
