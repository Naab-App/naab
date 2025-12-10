export const clinicsKeys = {
  all: ['clinics'] as const,
  lists: () => [...clinicsKeys.all, 'list'] as const,
  list: (params?: { page?: number; limit?: number }) =>
    [...clinicsKeys.lists(), params] as const,
  details: () => [...clinicsKeys.all, 'detail'] as const,
  detail: (id: string) => [...clinicsKeys.details(), id] as const,
  active: ['clinics', 'active'] as const,
  create: ['clinics', 'create'] as const,
  update: ['clinics', 'update'] as const,
  delete: ['clinics', 'delete'] as const,
  switch: ['clinics', 'switch'] as const
};

