export const savedFiltersKeys = {
  all: ['saved-filters'] as const,

  lists: () => [...savedFiltersKeys.all, 'list'] as const,
  list: (feature: string) => [...savedFiltersKeys.lists(), feature] as const,

  create: ['saved-filters', 'create'] as const,
  update: ['saved-filters', 'update'] as const,
  delete: ['saved-filters', 'delete'] as const
};

export const keys = savedFiltersKeys;
