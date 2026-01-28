export const userPreferencesKeys = {
  all: ['user-preferences'] as const,
  detail: () => [...userPreferencesKeys.all, 'detail'] as const,

  update: ['user-preferences', 'update'] as const
};
