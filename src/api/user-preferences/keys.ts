export const keys = {
  all: ['user-preferences'] as const,
  detail: () => [...keys.all, 'detail'] as const,

  update: ['user-preferences', 'update'] as const
};

export const userPreferencesKeys = keys;
