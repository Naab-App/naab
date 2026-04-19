export const keys = {
  all: ['invitations'] as const,
  listMine: () => [...keys.all, 'list-mine'] as const,
  accept: () => [...keys.all, 'accept'] as const,
  reject: () => [...keys.all, 'reject'] as const
};
