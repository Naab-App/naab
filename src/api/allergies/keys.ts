import type { GetAllergiesQueryParams } from './types';

export const allergiesKeys = {
  all: ['allergies'] as const,

  lists: () => [...allergiesKeys.all, 'list'] as const,
  list: (params?: GetAllergiesQueryParams) =>
    [...allergiesKeys.lists(), params] as const,

  patientAllergies: () => [...allergiesKeys.all, 'patient'] as const,
  patientAllergyList: (patientId: string) =>
    [...allergiesKeys.patientAllergies(), patientId] as const,

  create: ['allergies', 'create'] as const,
  update: ['allergies', 'update'] as const,
  delete: ['allergies', 'delete'] as const,
  assign: ['allergies', 'assign'] as const,
  remove: ['allergies', 'remove'] as const
};
