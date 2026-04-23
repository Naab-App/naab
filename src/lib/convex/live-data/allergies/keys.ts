import type { GetAllergiesQueryParams } from '../common/api-types';

export const keys = {
  all: ['allergies'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetAllergiesQueryParams) =>
    [...keys.lists(), params] as const,

  patientAllergies: () => [...keys.all, 'patient'] as const,
  patientAllergyList: (patientId: string) =>
    [...keys.patientAllergies(), patientId] as const,

  create: ['allergies', 'create'] as const,
  update: ['allergies', 'update'] as const,
  delete: ['allergies', 'delete'] as const,
  assign: ['allergies', 'assign'] as const,
  remove: ['allergies', 'remove'] as const
};

export const allergiesKeys = keys;
